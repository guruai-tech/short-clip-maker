"""เสียงพากย์ → ไทม์ไลน์ → มิกซ์เสียง"""
import hashlib
import json
import time
import unicodedata
import wave

import numpy as np
import pyloudnorm as pyln
import scipy.signal as ss
import soundfile as sf

import gemini
from clipkit import BUILD, OUTPUT, REMOTION, SOUNDS, STUDIO, channel
from tools import run_ffmpeg

FPS, SR, LEAD = 60, 48000, 0.12
OWN_TYPES = (".wav", ".mp3", ".m4a", ".aac", ".ogg", ".mp4")
plain = lambda s: s.replace("[[", "").replace("]]", "")


# ───────── 1. เสียงพากย์ ─────────
def _write_wav(path, samples, rate=24000):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes((np.clip(samples, -1, 1) * 32767).astype(np.int16).tobytes())


def _placeholder(path, phrases):
    """เสียงจำลอง (ตี๊ดเบาๆ) ยาวตามจำนวนตัวอักษร ใช้ดูหน้าตาโดยไม่เสียโควตา"""
    parts = []
    for p in phrases:
        n = max(1.2, 0.075 * len(p[1]))
        t = np.arange(int(n * 24000)) / 24000
        parts += [0.08 * np.sin(2 * np.pi * 220 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 4 * t)), np.zeros(int(0.25 * 24000))]
    _write_wav(path, np.concatenate(parts))


def voice(cid, clip, draft=False, redo=()):
    out = BUILD / cid / "voice"
    out.mkdir(parents=True, exist_ok=True)
    index_file = out / "index.json"
    index = json.loads(index_file.read_text(encoding="utf-8")) if index_file.exists() else {}
    ch = channel()
    name, style = ch.get("voice", "Puck"), ch.get("voice_style", "cheerful Thai creator, fast but clear")
    calls = 0
    for sc in clip["scenes"]:
        sid = sc["id"]
        path = out / f"{sid}.wav"
        text = "\n".join(p[1] for p in sc["phrases"])
        own = next((f for ext in OWN_TYPES if (f := STUDIO / "my_voice" / cid / f"{sid}{ext}").exists()), None)
        if own:
            stamp = f"own:{own.stat().st_mtime_ns}"
            if index.get(sid) != stamp or not path.exists():
                run_ffmpeg("-i", own, "-vn", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le", path)
                print(f"{sid}: ใช้เสียงอัดเอง {own.name}")
        else:
            stamp = hashlib.sha256(f"{gemini.model('tts')}|{name}|{style}|{text}".encode()).hexdigest()[:16]
            if path.exists() and index.get(sid) == stamp and sid not in redo:
                continue
            if draft:
                _placeholder(path, sc["phrases"])
                stamp = "draft"
            else:
                if calls:
                    time.sleep(6.5)  # เว้นจังหวะไม่ให้ชนลิมิตต่อนาที
                gemini.tts(text, path, name, style, sid)
                calls += 1
        index[sid] = stamp
        index_file.write_text(json.dumps(index, indent=2), encoding="utf-8")
        with wave.open(str(path), "rb") as w:
            print(f"{sid}: {w.getnframes() / w.getframerate():.1f} วินาที", flush=True)
    print(f"เรียก Gemini TTS {calls} ครั้ง")


def is_draft(cid, clip):
    index_file = BUILD / cid / "voice" / "index.json"
    index = json.loads(index_file.read_text(encoding="utf-8")) if index_file.exists() else {}
    return any(index.get(s["id"]) == "draft" for s in clip["scenes"])


def listen(cid, clip):
    pairs = [(s["id"], " ".join(p[1] for p in s["phrases"]), (BUILD / cid / "voice" / f"{s['id']}.wav").read_bytes())
             for s in clip["scenes"]]
    print(gemini.listen(pairs, cid))


# ───────── 2. ไทม์ไลน์ ─────────
def _read_wav(path):
    with wave.open(str(path), "rb") as h:
        rate = h.getframerate()
        x = np.frombuffer(h.readframes(h.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return rate, x


def _trim(rate, x):
    loud = np.where(np.abs(x) > np.abs(x).max() * 0.02)[0]
    if not len(loud):
        return x
    return x[max(loud[0] - int(0.05 * rate), 0):min(loud[-1] + int(0.18 * rate), len(x))]


def _silences(rate, x):
    step = rate // 50
    peaks = np.array([np.abs(x[i:i + step]).max() for i in range(0, len(x) - step, step)])
    quiet = peaks <= peaks.max() * 0.04
    runs, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if i - start >= 6 and start > 0:
                runs.append((start * 0.02, i * 0.02))
            start = None
    return runs


def _phrase_times(texts, rate, x):
    """เวลาเริ่มแต่ละประโยค: ประมาณจากความยาวข้อความ แล้วขยับเข้าหาช่วงเงียบที่ใกล้และยาว"""
    lengths = [sum(unicodedata.category(c) != "Mn" for c in t) for t in texts]
    total, duration = sum(lengths), len(x) / rate
    gaps = _silences(rate, x)
    times, used = [0.0], 0
    for length in lengths[:-1]:
        used += length
        guess = duration * used / total
        near = [g for g in gaps if abs((g[0] + g[1]) / 2 - guess) < 1.4 and g[1] - 0.05 > times[-1] + 0.5]
        if near:
            best = max(near, key=lambda g: (g[1] - g[0]) - 0.22 * abs((g[0] + g[1]) / 2 - guess))
            times.append(best[1] - 0.05)
        else:
            times.append(max(guess, times[-1] + 0.5))
    return times


def _voice_chain(x):
    b, a = ss.butter(2, 70 / (SR / 2), "high")
    x = ss.lfilter(b, a, x)
    sos = ss.butter(2, [2600 / (SR / 2), 5200 / (SR / 2)], "band", output="sos")
    x = x + 0.18 * ss.sosfilt(sos, x)
    over = np.abs(x) > 0.28
    return np.where(over, np.sign(x) * (0.28 + (np.abs(x) - 0.28) * 0.45), x)


def _srt_time(s):
    ms = int(round(s * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def timeline(cid, clip):
    fix_file = BUILD / cid / "starts.json"  # แก้เวลาขึ้นคำบรรยายเองได้: {"ชื่อฉาก": [0, 1.4, 3.1]}
    fixed = json.loads(fix_file.read_text(encoding="utf-8")) if fix_file.exists() else {}
    scenes, parts, clock = [], [], LEAD
    for sc in clip["scenes"]:
        path = BUILD / cid / "voice" / f"{sc['id']}.wav"
        if not path.exists():
            raise SystemExit(f"ยังไม่มีเสียงฉาก {sc['id']}: รันคำสั่ง voice ก่อน")
        rate, raw = _read_wav(path)
        x = _trim(rate, raw)
        dur = len(x) / rate
        starts = fixed.get(sc["id"]) or _phrase_times([p[1] for p in sc["phrases"]], rate, x)
        end = clock + dur + sc["tail"]
        sents = [{"t": round(starts[i], 3), "end": round(starts[i + 1] if i + 1 < len(starts) else dur, 3), "text": p[0]}
                 for i, p in enumerate(sc["phrases"])]
        scenes.append({"id": sc["id"], "start": round(clock, 3), "end": round(end, 3), "voiceEnd": round(clock + dur, 3), "sents": sents})
        parts.append((clock, rate, x))
        clock = end
    total = clock + 0.7
    scenes[-1]["end"] = round(total, 3)

    n = int(total * SR)
    track = np.zeros(n, np.float32)
    for start, rate, x in parts:
        y = ss.resample_poly(x, SR, rate).astype(np.float32)
        i = int(start * SR)
        track[i:i + len(y)] += y[:max(0, n - i)]
    track = _voice_chain(track).astype(np.float32)
    sf.write(str(BUILD / cid / "voice_track.wav"), track, SR, subtype="FLOAT")

    frames, step = int(round(total * FPS)), SR // FPS
    env = np.array([np.abs(track[i * step:(i + 1) * step + step // 2]).max() if i * step < n else 0 for i in range(frames)])
    env = np.clip(env / (np.percentile(env[env > 0.01], 95) + 1e-9), 0, 1)
    smooth = np.zeros_like(env)
    for i in range(len(env)):
        prev = smooth[i - 1] if i else 0
        smooth[i] = prev + (env[i] - prev) * (0.65 if env[i] > prev else 0.35)
    mouth = [round(float(v), 2) if v > 0.06 else 0 for v in smooth]

    tl = {"fps": FPS, "total": round(total, 3), "frames": frames, "scenes": scenes, "mouth": mouth}
    store = REMOTION / "src" / "data" / "timelines.json"
    all_tl = json.loads(store.read_text(encoding="utf-8")) if store.exists() else {}
    all_tl[cid] = tl
    store.write_text(json.dumps(all_tl, ensure_ascii=False), encoding="utf-8")

    out = OUTPUT / clip["folder"]
    out.mkdir(parents=True, exist_ok=True)
    lines, num = [], 1
    for sc in scenes:
        for s in sc["sents"]:
            lines += [str(num), f"{_srt_time(sc['start'] + s['t'])} --> {_srt_time(sc['start'] + s['end'])}", plain(s["text"]), ""]
            num += 1
    (out / "subtitles.srt").write_text("\n".join(lines), encoding="utf-8")
    print(f"ความยาวคลิป {total:.1f} วินาที")
    return tl


# ───────── 3. มิกซ์: พากย์ + เพลง (เบาลงตอนพูด) + เอฟเฟกต์ → -14 LUFS ─────────
FILES = {"whoosh": "whoosh_1.mp3", "whoosh2": "whoosh_2.mp3", "pop": "pop_2.mp3", "click": "click_2.mp3",
         "typing": "typing_1.mp3", "success": "ding_2.mp3", "like": "bell_2.mp3", "riser": "riser_2.mp3",
         "impact": "impact_1.mp3", "sparkle": "sparkle_1.mp3"}
MAXLEN = {"success": 1.4, "like": 1.2, "sparkle": 1.6, "impact": 1.8, "pop": 0.4, "click": 0.3, "whoosh": 0.8, "whoosh2": 0.8}


def _decode(path):
    raw = run_ffmpeg("-i", path, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-")
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def _fade(y, a=0.003, b=0.08):
    na, nb = min(len(y), int(a * SR)), min(len(y), int(b * SR))
    y[:na] *= np.linspace(0, 1, na)[:, None]
    y[len(y) - nb:] *= np.linspace(1, 0, nb)[:, None]
    return y


def _effect(name):
    y = _decode(SOUNDS / FILES[name])
    level = np.abs(y).max(1)
    y = y[max(0, np.where(level > level.max() * 0.04)[0][0] - 48):]
    if name in MAXLEN:
        y = y[:int(MAXLEN[name] * SR)]
    return _fade(y / np.abs(y).max())


def mix(cid, clip):
    tl = json.loads((REMOTION / "src" / "data" / "timelines.json").read_text(encoding="utf-8"))[cid]
    scenes = {s["id"]: s for s in tl["scenes"]}
    total = tl["total"]
    n = int(total * SR)
    sfx = {k: _effect(k) for k in FILES}

    def when(sid, pos):
        sc = scenes[sid]
        s = sc["sents"][pos[0]]
        return sc["start"] + s["t"] + pos[1] * (s["end"] - s["t"])

    def walk(node):
        if isinstance(node, dict):
            if "at" in node and "sfx" in node:
                yield node
            for v in node.values():
                yield from walk(v)
        elif isinstance(node, list):
            for v in node:
                yield from walk(v)

    fx = np.zeros((n, 2), np.float32)

    def put(y, t, db):
        i = int(round(t * SR))
        if i < 0:
            y, i = y[-i:], 0
        j = min(n, i + len(y))
        if j > i:
            fx[i:j] += y[:j - i] * 10 ** (db / 20)

    for sc in clip["scenes"]:
        for e in walk(sc["data"]):
            y, t = sfx[e["sfx"]], when(sc["id"], e["at"])
            if e["sfx"] == "typing" and e.get("to"):
                y = _fade(y[:max(1, int((when(sc["id"], e["to"]) - t) * SR))].copy(), 0.02, 0.06)
            put(y, t, e["db"])
    for idx, sc in enumerate(clip["scenes"][1:]):
        y = sfx["whoosh" if idx % 2 == 0 else "whoosh2"]
        env = np.convolve(np.abs(y).max(1), np.ones(960) / 960, "same")
        put(y, scenes[sc["id"]]["start"] + 0.01 - env.argmax() / SR, -11)

    meter = pyln.Meter(SR)
    voice_x, _ = sf.read(str(BUILD / cid / "voice_track.wav"), dtype="float32")
    voice_x = np.pad(voice_x[:n], (0, max(0, n - len(voice_x))))
    active = np.abs(voice_x) > 0.01
    voice_x *= 10 ** ((-16 - meter.integrated_loudness(np.stack([voice_x[active]] * 2, 1))) / 20)

    m = _decode(SOUNDS / clip["music"])
    level = np.abs(m).max(1)
    on = np.where(level > level.max() * 0.01)[0]
    m = m[on[0]:on[-1] + 1]
    x = int(0.03 * SR)
    ramp = np.linspace(0, 1, x)[:, None]
    music = m.copy()
    while len(music) < n:
        music[-x:] = music[-x:] * (1 - ramp) + m[:x] * ramp
        music = np.concatenate([music, m[x:]])
    music = music[:n].astype(np.float32)
    music *= 10 ** ((-19 - meter.integrated_loudness(music)) / 20)
    win = SR // 50
    speaking = (np.array([np.abs(voice_x[i:i + win]).max() for i in range(0, n, win)]) > 0.02).astype(float)
    smooth = np.zeros_like(speaking)
    for i in range(len(speaking)):
        prev = smooth[i - 1] if i else 0
        smooth[i] = prev + (speaking[i] - prev) * (0.6 if speaking[i] > prev else 0.06)
    duck = np.interp(np.arange(n), np.arange(len(smooth)) * win + win / 2, smooth)
    music *= (10 ** ((-1 - 9 * duck) / 20))[:, None]
    music[-int(1.0 * SR):] *= np.linspace(1, 0, int(1.0 * SR))[:, None]

    out = music + fx
    out += voice_x[:, None]
    out = np.tanh(out * 0.9) / 0.9
    for _ in range(3):
        out *= 10 ** ((-14 - meter.integrated_loudness(out)) / 20)
        out = np.clip(out, -0.80, 0.80)
    sf.write(str(BUILD / cid / "mix.wav"), out.astype(np.float32), SR, subtype="PCM_24")

    meta_file = SOUNDS / "sounds.json"
    meta = json.loads(meta_file.read_text(encoding="utf-8")) if meta_file.exists() else {}
    lines = ["เสียงประกอบจาก Openverse (CC0 / Public Domain ไม่บังคับให้เครดิต)", ""]
    for role, f in [*FILES.items(), ("music", clip["music"])]:
        d = meta.get(f)
        if d:
            lines.append(f"- {role}: \"{d['title']}\" โดย {d['creator']} [{d['license']}] {d['foreign_landing_url']}")
    (OUTPUT / clip["folder"] / "sound_credits.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
