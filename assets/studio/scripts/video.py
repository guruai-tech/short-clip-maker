"""ภาพ: ภาพนิ่งตรวจหน้าตา → เรนเดอร์ → รวมกับเสียง"""
import hashlib
import json
import os
import shutil
import subprocess

from PIL import Image, ImageDraw

import audio
from clipkit import BUILD, OUTPUT, REMOTION, STUDIO
from tools import node, run_ffmpeg


def stills(cid, times, scale, out):
    shutil.rmtree(out, ignore_errors=True)
    r = subprocess.run([node(), "stills.mjs", cid, str(scale), str(out), *[f"{t:.2f}" for t in times]], cwd=REMOTION)
    if r.returncode:
        raise SystemExit("ถ่ายภาพตัวอย่างไม่สำเร็จ อ่านข้อความผิดพลาดด้านบน")
    return sorted(out.glob("*.png"))


def preview(cid, clip):
    """ภาพนิ่งฉากละ 2 จังหวะ เรียงเป็นแผ่นเดียว ดูก่อนเรนเดอร์จริง"""
    tl = audio.timeline(cid, clip)
    moments = []
    for sc in tl["scenes"]:
        dur = sc["end"] - sc["start"]
        moments += [(sc["id"], sc["start"] + dur * 0.4), (sc["id"], sc["end"] - 0.3)]
    files = stills(cid, [t for _, t in moments], 0.3, BUILD / cid / "stills")
    w, h = Image.open(files[0]).size
    for old in (BUILD / cid).glob("preview_*.jpg"):
        old.unlink()
    for page in range(0, len(files), 12):
        group = files[page:page + 12]
        sheet = Image.new("RGB", (6 * w, ((len(group) + 5) // 6) * h), "black")
        for i, f in enumerate(group):
            im = Image.open(f).convert("RGB")
            d = ImageDraw.Draw(im)
            sid, t = moments[page + i]
            d.rectangle([0, h - 20, 150, h], fill="black")
            d.text((4, h - 17), f"{sid} {t:.1f}s", fill="yellow")
            sheet.paste(im, ((i % 6) * w, (i // 6) * h))
        name = BUILD / cid / f"preview_{page // 12 + 1}.jpg"
        sheet.save(name, quality=88)
        print("ภาพตัวอย่าง:", name)


def _signature(cid):
    """เปลี่ยนบท เสียง หรือโค้ดอนิเมชันเมื่อไร ต้องเรนเดอร์ใหม่ทั้งหมด"""
    h = hashlib.sha256()
    data = REMOTION / "src" / "data"
    for name in ("clips.json", "timelines.json"):
        h.update(json.dumps(json.loads((data / name).read_text(encoding="utf-8"))[cid], sort_keys=True).encode())
    for f in sorted((REMOTION / "src").glob("*.ts*")):
        h.update(f.read_bytes())
    for f in sorted((REMOTION / "public").rglob("*")):
        if f.is_file() and not f.name.startswith("_"):
            h.update(f"{f.name}:{f.stat().st_size}:{f.stat().st_mtime_ns}".encode())
    return h.hexdigest()


def render(cid, clip):
    audio.timeline(cid, clip)
    out = BUILD / cid / "render"
    sig, sig_file = _signature(cid), out / "signature.txt"
    if out.exists() and (not sig_file.exists() or sig_file.read_text() != sig):
        shutil.rmtree(out)
    out.mkdir(parents=True, exist_ok=True)
    sig_file.write_text(sig)
    workers = os.getenv("CONC") or max(1, min(8, (os.cpu_count() or 4) // 2))
    r = subprocess.run([node(), "render.mjs", cid, str(out), str(workers)], cwd=REMOTION)
    if r.returncode:
        raise SystemExit("เรนเดอร์ไม่สำเร็จ ถ้าเครื่องค้างหรือหน่วยความจำไม่พอ ให้ตั้ง CONC=1 แล้วรันคำสั่งเดิม (จะทำต่อจากที่ค้าง)")
    audio.mix(cid, clip)
    folder = OUTPUT / clip["folder"]
    mp4 = folder / f"{clip['folder']}.mp4"
    silent = out / "video.mp4"
    run_ffmpeg("-f", "concat", "-safe", "0", "-i", out / "list.txt", "-c", "copy", silent)
    run_ffmpeg("-i", silent, "-i", BUILD / cid / "mix.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy",
               "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", mp4)
    silent.unlink()
    post_text(clip)
    print(f"เสร็จแล้ว: {mp4} ({mp4.stat().st_size / 1e6:.1f} MB)")


def post_text(clip):
    lines = ["【ข้อความโพสต์】", clip["caption"], "", clip["tags"], ""]
    if clip["sources"]:
        lines += ["【แหล่งอ้างอิง】", *[f"- {u}" for u in clip["sources"]], ""]
    lines += ["【ก่อนโพสต์】", "- เสียงพากย์สร้างด้วย AI ให้เปิดป้าย \"เนื้อหาสร้างโดย AI\" ของแพลตฟอร์ม (ถ้าอัดเสียงเองไม่ต้อง)"]
    if clip["note"]:
        lines.append(f"- {clip['note']}")
    folder = OUTPUT / clip["folder"]
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "post.txt").write_text("\n".join(lines) + "\n", encoding="utf-8-sig")
