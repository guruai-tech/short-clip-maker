"""สร้าง (หรืออัปเดต) สตูดิโอทำคลิปในโฟลเดอร์ของผู้ใช้ แล้วติดตั้งของที่ต้องใช้

  python new_studio.py <โฟลเดอร์>            สร้างใหม่
  python new_studio.py <โฟลเดอร์> --update   อัปเดตโค้ดของสตูดิโอเดิม (ไม่แตะคลิป คีย์ channel.json มาสคอตที่แก้เอง)
  --no-install                               คัดลอกไฟล์อย่างเดียว
"""
import shutil
import subprocess
import sys
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parent.parent / "assets" / "studio"


def main(argv):
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 1:
        raise SystemExit(__doc__)
    if not (3, 10) <= sys.version_info[:2] <= (3, 14):
        raise SystemExit("ต้องใช้ Python 3.10 ถึง 3.14 (แนะนำ 3.13)")
    target = Path(args[0]).resolve()
    update = "--update" in argv
    exists = (target / "scripts" / "clip.py").exists()
    if exists and not update:
        raise SystemExit(f"{target} เป็นสตูดิโออยู่แล้ว ใช้ --update ถ้าต้องการอัปเดต")
    if not exists and target.exists() and any(target.iterdir()):
        print(f"หมายเหตุ: {target} มีไฟล์อยู่แล้ว จะเพิ่มเฉพาะไฟล์ที่ยังไม่มี")

    # ไฟล์ที่ผู้ใช้อาจแก้เอง: ไม่ทับถ้ามีอยู่แล้ว
    for src in TEMPLATE.rglob("*"):
        if src.is_dir() or "__pycache__" in src.parts or "node_modules" in src.parts:
            continue
        rel = src.relative_to(TEMPLATE)
        dest = target / {"env.example": ".env", "gitignore.example": ".gitignore"}.get(rel.as_posix(), rel.as_posix())
        engine = rel.parts[0] == "scripts" or rel.as_posix() in ("requirements.txt", "remotion/render.mjs", "remotion/stills.mjs", "remotion/src/Cover.tsx")
        if dest.exists() and not engine:
            continue
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
    for name in ("my_voice", "remotion/public"):
        (target / name).mkdir(parents=True, exist_ok=True)
    print("คัดลอกไฟล์สตูดิโอแล้ว:", target)
    if "--no-install" in argv:
        return

    venv = target / ".venv"
    python = venv / ("Scripts/python.exe" if sys.platform == "win32" else "bin/python")
    if not python.exists():
        print("สร้างสภาพแวดล้อม Python (.venv)…", flush=True)
        subprocess.run([sys.executable, "-m", "venv", str(venv)], check=True)
    print("ติดตั้งแพ็กเกจ Python…", flush=True)
    subprocess.run([str(python), "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", str(target / "requirements.txt")], check=True)
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("ไม่พบ Node.js/npm: ติดตั้ง Node.js LTS จาก https://nodejs.org แล้วรันคำสั่งเดิมพร้อม --update")
    print("ติดตั้ง Remotion (ครั้งแรกใช้เวลาหลายนาที)…", flush=True)
    subprocess.run([npm, "install", "--no-audit", "--no-fund"], cwd=target / "remotion", check=True)
    print("\nติดตั้งเสร็จ เหลือใส่คีย์ Gemini ในไฟล์ .env แล้วรัน: scripts/clip.py doctor")


if __name__ == "__main__":
    main(sys.argv[1:])
