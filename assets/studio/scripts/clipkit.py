"""เครื่องมือเขียนคลิป: ไฟล์ clips/<ชื่อ>.py เรียกฟังก์ชันในนี้  (คำอธิบายฉากทุกแบบอยู่ใน references/scenes.md ของ skill)

phrases = (ข้อความบนจอ, คำอ่านออกเสียง)   [[คำ]] = คำเน้นสี
at(i, k) = ให้เกิดตอนประโยคที่ i (เริ่มนับ 0) ผ่านไปแล้วสัดส่วน k (0 ถึง 1)
"""
import json
import re
import runpy
import subprocess
from pathlib import Path

STUDIO = Path(__file__).resolve().parent.parent
CLIPS_DIR = STUDIO / "clips"
BUILD = STUDIO / "build"
OUTPUT = STUDIO / "output"
REMOTION = STUDIO / "remotion"
SOUNDS = STUDIO / "sounds"

SFX_DB = {"pop": -10, "click": -7, "typing": -15, "success": -24, "like": -22, "impact": -14, "sparkle": -20, "riser": -16}


def _theme(pill, accent, a, b, c, d):
    return {"pill": pill, "accent": accent, "bg": f"linear-gradient(150deg, {a} 0%, {b} 38%, {c} 68%, {d} 100%)"}


THEMES = {
    "pink": _theme("#D7263D", "#D7263D", "#E7B7D2", "#B9B3EC", "#9DCFE6", "#F2D6BE"),
    "orange": _theme("#E2430C", "#FF5A1F", "#F8CDAA", "#F3AFAF", "#C9B5E8", "#A9D7E4"),
    "blue": _theme("#1D4ED8", "#2F6FEB", "#B7D8F4", "#B5B8F0", "#D6C2EE", "#F4D9C8"),
    "green": _theme("#0F7A52", "#12936A", "#BFE6CF", "#A9DCE0", "#B9C4EF", "#F1E0B8"),
    "purple": _theme("#6D28D9", "#7C3AED", "#D3C2F5", "#F0BEDD", "#F6D3B9", "#AFD9EA"),
}

# ช่องที่ฉากแต่ละแบบต้องมี
KINDS = {
    "big": ["head"], "list": ["rows"], "chat": ["app", "msgs"], "file": ["name", "lines"], "browser": ["url"],
    "repo": ["owner", "name", "desc", "cr"], "flow": ["nodes"], "compare": ["left", "right"], "quiz": ["title", "options"],
    "call": ["caller", "bubbles"], "audio": ["title"], "talk": ["bubbles"], "upload": ["title", "files"], "image": ["src"],
    "cta": ["prompt", "word", "follow", "type", "send"], "course": ["head", "url"],
}


def at(i, k=0.0, sfx=None, to=None, **kw):
    d = {"at": [i, k], **kw}
    if sfx:
        d["sfx"] = sfx
        d["db"] = SFX_DB[sfx]
    if to:
        d["to"] = list(to)
    return d


def scene(sid, kind, data, *phrases, tail=0.18):
    return {"id": sid, "kind": kind, "data": data, "tail": tail, "phrases": [list(p) for p in phrases]}


def row(icon, text, i, k=0.0, tone="plain", sub=None, sfx="pop"):
    return at(i, k, sfx, icon=icon, text=text, tone=tone, sub=sub)


def cta(prompt, word, *phrases, sid="cta"):
    """ชวนคอมเมนต์: ปุ่มติดตาม + ช่องคอมเมนต์พิมพ์คำว่า word  (ต้องมีอย่างน้อย 2 ประโยค)"""
    data = {"prompt": prompt, "word": word, "follow": at(0, 0.45, "click"),
            "type": at(0, 0.6, "typing", to=(1, 0.45)), "send": at(1, 0.6, "click")}
    return scene(sid, "cta", data, *phrases, tail=0.35)


def repo(owner, name, desc, pills, cmd, cr, *phrases, stamp=None, sid="repo"):
    """การ์ดโปรเจกต์ GitHub: pills = [(icon, text, i, k)], cmd = (text, i, k0, k1)"""
    data = {"owner": owner, "name": name, "desc": desc, "cr": cr,
            "pills": [at(i, k, "pop", icon=ic, text=tx) for ic, tx, i, k in pills],
            "cmd": at(cmd[1], cmd[2], "typing", text=cmd[0], to=(cmd[1], cmd[3]))}
    if stamp:
        data["stamp"] = stamp
    return scene(sid, "repo", data, *phrases)


_loaded = None


def clip(*, id, folder, title, scenes, theme="purple", music="music_1.mp3", cover="", caption="", tags="",
         sources=(), note=None, endcard=True):
    """ประกาศหนึ่งคลิป (หนึ่งไฟล์ = หนึ่งคลิป)"""
    global _loaded
    _loaded = {"id": id, "folder": folder, "title": list(title), "scenes": list(scenes), "theme": theme, "music": music,
               "cover": cover, "caption": caption, "tags": tags, "sources": list(sources), "note": note,
               "endcard": endcard}


def channel():
    return json.loads((STUDIO / "channel.json").read_text(encoding="utf-8-sig"))


def _endcard(cfg):
    """ฉากท้ายคลิปจาก channel.json (เช่น โปรโมตร้านหรือคอร์สของเราเอง)"""
    chips = [at(0, k, "pop", icon=ic, text=tx) for k, (ic, tx) in zip((0.45, 0.7, 0.92), cfg.get("chips", []))]
    data = {"icon": cfg.get("icon", "Store"), "head": cfg["head"], "sub": cfg.get("sub", ""), "chips": chips, "url": at(1, 0.3, "impact", text=cfg["url"])}
    return scene("endcard", "course", data, *cfg["lines"], tail=0.5)


def load(cid):
    """อ่าน clips/<cid>.py แล้วประกอบเป็นข้อมูลคลิปพร้อมใช้"""
    global _loaded
    path = CLIPS_DIR / f"{cid}.py"
    if not path.exists():
        have = ", ".join(sorted(p.stem for p in CLIPS_DIR.glob("*.py"))) or "(ยังไม่มี)"
        raise SystemExit(f"ไม่พบ {path}\nคลิปที่มี: {have}")
    _loaded = None
    import sys
    sys.modules.setdefault("clipkit", sys.modules[__name__])
    runpy.run_path(str(path))
    if _loaded is None:
        raise SystemExit(f"{path.name} ต้องเรียก clip(...) หนึ่งครั้ง")
    c = _loaded
    ch = channel()
    end = ch.get("endcard", {})
    if c.pop("endcard") and end.get("enabled"):
        c["scenes"].append(_endcard(end))
    if c["theme"] not in THEMES:
        raise SystemExit(f"ไม่มีธีม {c['theme']} เลือกได้: {', '.join(THEMES)}")
    c["themeName"], c["theme"] = c["theme"], THEMES[c["theme"]]
    c["channel"] = {"channel_name": ch.get("channel_name", ""), "tagline": ch.get("tagline", ""),
                    "icon": ch.get("icon", "Sprout"), "mascot": ch.get("mascot", {})}
    return c


def icon_names():
    cache = BUILD / "icons.json"
    if not cache.exists():
        BUILD.mkdir(parents=True, exist_ok=True)
        js = "process.stdout.write(JSON.stringify(Object.keys(require('lucide-react').icons)))"
        r = subprocess.run(["node", "-e", js], cwd=REMOTION, capture_output=True, text=True)
        if r.returncode:
            return None  # ยังไม่ได้ npm install
        cache.write_text(r.stdout, encoding="utf-8")
    return set(json.loads(cache.read_text(encoding="utf-8")))


def validate(cid, c):
    """ตรวจบทก่อนใช้โควตาเสียง คืน (ข้อผิดพลาด, คำเตือน)"""
    errors, warns = [], []
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", cid) or c["id"] != cid:
        errors.append(f"id ต้องตรงกับชื่อไฟล์ และใช้ได้แค่ a-z 0-9 ขีดกลาง (ไฟล์ {cid} / id {c['id']})")
    if len(c["title"]) != 2:
        errors.append("title ต้องมี 2 บรรทัด")
    for line in c["title"]:
        if len(re.sub(r"\[\[|\]\]", "", line)) > 20:
            warns.append(f"หัวเรื่อง '{line}' ยาวเกิน 20 ตัวอักษร อาจล้นจอ")
    if not (SOUNDS / c["music"]).exists():
        errors.append(f"ไม่พบเพลง sounds/{c['music']}")
    scenes = c["scenes"]
    if len(scenes) < 2:
        errors.append("ต้องมีอย่างน้อย 2 ฉาก")
        return errors, warns
    ids = [s["id"] for s in scenes]
    if len(set(ids)) != len(ids):
        errors.append(f"รหัสฉากซ้ำ: {ids}")
    for s in (scenes[0], scenes[-1]):
        if len(s["phrases"]) < 2:
            errors.append(f"ฉาก {s['id']} (ฉากแรก/ฉากสุดท้าย) ต้องมีอย่างน้อย 2 ประโยค")
    icons = icon_names()

    def walk(node, sid, n):
        if isinstance(node, dict):
            for key in ("at", "to"):
                if key in node:
                    i, k = node[key]
                    if not (0 <= i < n and 0 <= k <= 1):
                        errors.append(f"ฉาก {sid}: {key}={node[key]} เกินจำนวนประโยค ({n}) หรือ k ไม่อยู่ใน 0..1")
            if "tr_at" in node and not 0 <= node["tr_at"][0] < n:
                errors.append(f"ฉาก {sid}: tr_at={node['tr_at']} เกินจำนวนประโยค")
            name = node.get("icon")
            if name and icons and name not in icons:
                errors.append(f"ฉาก {sid}: ไม่มีไอคอนชื่อ '{name}' (ดูชื่อที่ lucide.dev/icons เขียนแบบ PascalCase)")
            for v in node.values():
                walk(v, sid, n)
        elif isinstance(node, list):
            for v in node:
                walk(v, sid, n)

    for s in scenes:
        sid, kind, data = s["id"], s["kind"], s["data"]
        if not re.fullmatch(r"[a-zA-Z0-9_-]+", sid):
            errors.append(f"รหัสฉาก '{sid}' ใช้ได้แค่ตัวอังกฤษ ตัวเลข - _")
        if kind not in KINDS:
            errors.append(f"ฉาก {sid}: ไม่มีฉากแบบ '{kind}' เลือกได้: {', '.join(KINDS)}")
            continue
        missing = [k for k in KINDS[kind] if k not in data]
        if missing:
            errors.append(f"ฉาก {sid} ({kind}) ขาด: {', '.join(missing)}")
        if kind == "image" and "src" in data and not (REMOTION / "public" / data["src"]).exists():
            errors.append(f"ฉาก {sid}: ไม่พบไฟล์ remotion/public/{data['src']}")
        walk(data, sid, len(s["phrases"]))
        for p in s["phrases"]:
            if len(p) != 2:
                errors.append(f"ฉาก {sid}: แต่ละประโยคต้องเป็น (ข้อความบนจอ, คำอ่าน)")
            elif len(re.sub(r"\[\[|\]\]", "", p[0])) > 48:
                warns.append(f"ฉาก {sid}: คำบรรยายยาวไป อาจเป็น 2 บรรทัดขึ้นไป: {p[0]}")
    return errors, warns


def publish_data(cid, c):
    """เขียนข้อมูลคลิปให้ฝั่งอนิเมชันอ่าน"""
    path = REMOTION / "src" / "data" / "clips.json"
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    data[cid] = c
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
