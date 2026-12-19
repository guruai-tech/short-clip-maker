"""ปกคลิป 1080x1920: แบบฟรี (ภาพจากคลิป) หรือแบบ Gemini วาด (ต้องเปิดการชำระเงิน) + หัวเรื่องภาษาไทย"""
import io
import json
import shutil

from PIL import Image

import audio
import gemini
import video
from clipkit import BUILD, OUTPUT, REMOTION, channel

STYLE = ("Vertical 9:16 short-video cover illustration, vibrant 3D-cartoon style, clean composition, high contrast, "
         "the mascot is in the lower half and large; the top 35% of the image is a calm, softly gradient area with no objects "
         "(reserved for a title). ABSOLUTELY NO text, letters, numbers, logos or watermarks anywhere in the image. ")


def free(cid, clip):
    tl = audio.timeline(cid, clip)
    hook = tl["scenes"][0]
    frame = video.stills(cid, [hook["end"] - 0.35], 1, BUILD / cid / "cover")[0]
    out = OUTPUT / clip["folder"] / "cover.png"
    Image.open(frame).convert("RGB").save(out, optimize=True)
    print("ปก (จากภาพในคลิป):", out)


def ai(cid, clip, redo=False):
    if not clip["cover"]:
        raise SystemExit("ใส่ cover=\"คำบรรยายฉากปกเป็นภาษาอังกฤษ\" ในไฟล์คลิปก่อน")
    raw = BUILD / cid / "cover_raw.png"
    if redo or not raw.exists():
        tl = audio.timeline(cid, clip)
        ref = video.stills(cid, [tl["scenes"][1]["start"] + 0.5], 1, BUILD / cid / "cover")[0]
        buf = io.BytesIO()
        Image.open(ref).crop((0, 960, 1080, 1920)).save(buf, "PNG")
        desc = channel().get("mascot", {}).get("description", "")
        prompt = (f"Keep the mascot character from the reference image EXACTLY the same ({desc}). " + STYLE + "Scene: " + clip["cover"])
        raw.write_bytes(gemini.image(prompt, buf.getvalue(), cid))
    # วางหัวเรื่องไทยด้วยเบราว์เซอร์ (Remotion) เพื่อให้สระและวรรณยุกต์ถูกต้อง
    shutil.copy2(raw, REMOTION / "public" / "_cover.png")
    data = {"image": "_cover.png", "title": clip["title"], "accent": clip["theme"]["accent"]}
    (REMOTION / "src" / "data" / "cover.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    frame = video.stills("cover", [0], 1, BUILD / cid / "cover")[0]
    out = OUTPUT / clip["folder"] / "cover.png"
    Image.open(frame).convert("RGB").save(out, optimize=True)
    print("ปก (Gemini):", out)
