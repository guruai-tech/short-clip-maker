"""คุยกับ Gemini: คีย์ของผู้ใช้อยู่ในไฟล์ .env ที่โฟลเดอร์สตูดิโอ  ห้ามพิมพ์หรือคัดลอกค่าคีย์"""
import os
import time
import wave

from clipkit import STUDIO, channel

DEFAULT_MODELS = {"tts": "gemini-3.8-flash-tts", "image": "gemini-3.1-flash-image", "check": "gemini-3.8-flash"}
_clients = {}


def model(kind):
    return channel().get("models", {}).get(kind) or DEFAULT_MODELS[kind]


def keys():
    """GEMINI_API_KEY, GEMINI_API_KEY_2, ... จาก .env ของสตูดิโอ (หรือไฟล์ที่ ENV_FILE ชี้) และตัวแปรของเครื่อง"""
    from dotenv import dotenv_values

    found = []
    sources = []
    for path in (os.getenv("ENV_FILE"), STUDIO / ".env"):
        if path and os.path.exists(path):
            sources.append(dotenv_values(path, encoding="utf-8-sig"))
    sources.append(os.environ)
    for values in sources:
        for name in sorted(n for n in values if n.startswith("GEMINI_API_KEY")):
            value = (values[name] or "").strip()
            if value and value not in found:
                found.append(value)
    return found


def _client(key):
    from google import genai

    if key not in _clients:
        _clients[key] = genai.Client(api_key=key, http_options={"api_version": "v1beta"})
    return _clients[key]


def call(fn, label=""):
    """เรียก fn(client) ถ้าคีย์หนึ่งใช้ไม่ได้ลองคีย์ถัดไป"""
    ks = keys()
    if not ks:
        raise SystemExit("ยังไม่มีคีย์ Gemini: เปิดไฟล์ .env ในโฟลเดอร์สตูดิโอ แล้วใส่ GEMINI_API_KEY=คีย์ของคุณ (สร้างที่ https://aistudio.google.com/apikey)")
    errors = []
    for attempt in range(4):
        errors = []
        for key in ks:
            try:
                return fn(_client(key))
            except Exception as error:
                message = str(error)
                for secret in ks:
                    message = message.replace(secret, "***")
                errors.append(message[:600])
        text = " ".join(errors)
        if "PerDay" in text or "per_day" in text.lower():
            raise SystemExit(f"{label}: โควตาฟรีของวันนี้หมดแล้ว รีเซ็ตเที่ยงคืนเวลาแปซิฟิก (ประมาณ 14:00–15:00 น. ไทย) "
                             "ระหว่างรอ: อัดเสียงเอง (my_voice/) หรือดูตัวอย่างภาพด้วย --draft")
        if "limit: 0" in text or "FAILED_PRECONDITION" in text:
            raise SystemExit(f"{label}: โมเดลนี้ใช้ฟรีไม่ได้ ต้องเปิดการชำระเงินใน AI Studio ({errors[-1][:200]})")
        if "API key not valid" in text or "API_KEY_INVALID" in text:
            raise SystemExit(f"{label}: คีย์ไม่ถูกต้อง ตรวจไฟล์ .env อีกครั้ง")
        if attempt < 3:
            wait = 40 if "429" in text else 6
            print(f"  {label}: ยังไม่สำเร็จ รอ {wait} วินาทีแล้วลองใหม่", flush=True)
            time.sleep(wait)
    raise SystemExit(f"{label}: เรียก Gemini ไม่สำเร็จ: {errors[-1][:300]}")


def tts(text, path, voice, style, label):
    from google.genai import types

    def run(client):
        r = client.models.generate_content(
            model=model("tts"),
            contents=[types.Content(role="user", parts=[types.Part(text=text, speech_metadata={"style": style})])],
            config=types.GenerateContentConfig(response_modalities=["AUDIO"], speech_config={"voice_config": {"voice": voice}}),
        )
        data = r.candidates[0].content.parts[0].inline_data.data
        if not data:
            raise RuntimeError("no audio")
        return data

    data = call(run, label)
    if data[:4] == b"RIFF":
        path.write_bytes(data)
    else:
        with wave.open(str(path), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(24000)
            w.writeframes(data)


def image(prompt, ref_png, label):
    from google.genai import types

    def run(client):
        r = client.models.generate_content(
            model=model("image"),
            contents=[types.Content(role="user", parts=[types.Part.from_bytes(data=ref_png, mime_type="image/png"), types.Part(text=prompt)])],
            config=types.GenerateContentConfig(response_modalities=["IMAGE"], image_config=types.ImageConfig(aspect_ratio="9:16")),
        )
        for p in r.candidates[0].content.parts:
            if getattr(p, "inline_data", None) and p.inline_data.data:
                return p.inline_data.data
        raise RuntimeError("no image in response")

    return call(run, label)


def listen(pairs, label):
    """pairs = [(scene_id, script, wav_bytes)] ให้ Gemini ฟังแล้วรายงานคำที่อ่านผิด"""
    from google.genai import types

    ask = ("Each audio below is one scene of Thai voiceover, preceded by its script. Listen carefully and report ONLY real problems: "
           "a word clearly mispronounced, a word skipped/added/repeated, garbled sound, or cut-off audio. For English brand names say how it actually sounded. "
           "Do not report style, pacing or acceptable Thai-accented English. Answer in Thai as lines 'scene_id: problem (heard as ...)' or 'scene_id: OK'.")
    parts = [types.Part(text=ask)]
    for sid, script, wav in pairs:
        parts += [types.Part(text=f"scene_id {sid} script: {script}"), types.Part.from_bytes(data=wav, mime_type="audio/wav")]
    return call(lambda c: c.models.generate_content(model=model("check"), contents=[types.Content(role="user", parts=parts)]).text, label)
