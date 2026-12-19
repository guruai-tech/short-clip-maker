"""คำสั่งเดียวคุมทั้งสตูดิโอ (รันด้วย Python ใน .venv)

  clip.py doctor                      ตรวจว่าเครื่องพร้อมไหม
  clip.py list                        ดูคลิปที่มี
  clip.py check   <คลิป>              ตรวจบทก่อนทำเสียง
  clip.py voice   <คลิป> [--draft] [--redo ฉาก ...]
  clip.py listen  <คลิป>              ให้ Gemini ฟังหาคำอ่านผิด
  clip.py preview <คลิป>              ภาพนิ่งทุกฉาก (ตรวจหน้าตา)
  clip.py render  <คลิป>              เรนเดอร์ MP4 + ข้อความโพสต์ + ซับ
  clip.py cover   <คลิป> [--ai] [--redo]
  clip.py sounds  search <คำค้น> | add <id> <ชื่อไฟล์>
"""
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")

import clipkit  # noqa: E402


def doctor():
    import importlib
    import shutil
    import subprocess

    ok = True

    def report(good, text, fix=""):
        nonlocal ok
        ok &= bool(good)
        print(("✅ " if good else "❌ ") + text + ("" if good else f"  → {fix}"))

    report((3, 10) <= sys.version_info[:2] <= (3, 14), f"Python {sys.version.split()[0]}", "ใช้ Python 3.13")
    for mod in ("numpy", "scipy", "soundfile", "pyloudnorm", "PIL", "google.genai", "dotenv", "imageio_ffmpeg"):
        try:
            importlib.import_module(mod)
            report(True, f"แพ็กเกจ {mod}")
        except Exception:
            report(False, f"แพ็กเกจ {mod}", "รัน new_studio.py --update อีกครั้ง")
    node = shutil.which("node")
    version = subprocess.run([node, "-v"], capture_output=True, text=True).stdout.strip() if node else "ไม่พบ"
    report(node and int(version.lstrip("v").split(".")[0]) >= 18, f"Node.js {version}", "ติดตั้ง Node.js LTS จาก nodejs.org")
    report((clipkit.REMOTION / "node_modules" / "remotion").exists(), "ติดตั้ง Remotion แล้ว", "รัน npm install ในโฟลเดอร์ remotion")
    import gemini

    n = len(gemini.keys())
    report(n, f"คีย์ Gemini ({n} ตัว)", "ใส่ GEMINI_API_KEY ในไฟล์ .env")
    print("พร้อมทำคลิป" if ok else "ยังไม่พร้อม แก้ข้อที่เป็น ❌ ก่อน")


def load_checked(cid):
    c = clipkit.load(cid)
    errors, warns = clipkit.validate(cid, c)
    for w in warns:
        print("⚠️ ", w)
    if errors:
        raise SystemExit("บทมีข้อผิดพลาด:\n- " + "\n- ".join(errors))
    clipkit.publish_data(cid, c)
    return c


def main(argv):
    if not argv:
        raise SystemExit(__doc__)
    cmd, args = argv[0], argv[1:]
    if cmd == "doctor":
        return doctor()
    if cmd == "list":
        return print("\n".join(sorted(p.stem for p in clipkit.CLIPS_DIR.glob("*.py"))) or "(ยังไม่มีคลิป)")
    if cmd == "sounds" and len(args) >= 2:
        import sounds

        return sounds.search(" ".join(args[1:])) if args[0] == "search" else sounds.add(args[1], args[2])
    if cmd not in ("check", "voice", "listen", "preview", "render", "cover") or not args:
        raise SystemExit(__doc__)
    cid = args[0]
    c = load_checked(cid)
    if cmd == "check":
        return print(f"บทผ่าน: {len(c['scenes'])} ฉาก (ใช้คำขอเสียง Gemini สูงสุด {len(c['scenes'])} ครั้ง)")
    import audio
    import video

    if cmd == "voice":
        redo = args[args.index("--redo") + 1:] if "--redo" in args else ()
        audio.voice(cid, c, draft="--draft" in args, redo=redo)
    elif cmd == "listen":
        audio.listen(cid, c)
    elif cmd == "preview":
        video.preview(cid, c)
    elif cmd == "render":
        if audio.is_draft(cid, c) and "--draft" not in args:
            raise SystemExit("คลิปนี้ยังเป็นเสียงจำลอง รันคำสั่ง voice (ไม่ใส่ --draft) ก่อน")
        video.render(cid, c)
    elif cmd == "cover":
        import cover

        cover.ai(cid, c, "--redo" in args) if "--ai" in args else cover.free(cid, c)


if __name__ == "__main__":
    main(sys.argv[1:])
