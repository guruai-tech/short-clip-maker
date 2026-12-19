"""หาเสียงประกอบเพิ่มจาก Openverse เฉพาะสิทธิ์ CC0 / Public Domain (ใช้ได้โดยไม่ต้องให้เครดิต)"""
import json
import urllib.parse
import urllib.request

from clipkit import SOUNDS

API = "https://api.openverse.org/v1/audio/"
AGENT = {"User-Agent": "short-clip-studio/1.0"}


def _get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=60)


def search(query):
    q = urllib.parse.urlencode({"q": query, "license": "cc0,pdm", "page_size": 10})
    for r in json.load(_get(f"{API}?{q}"))["results"]:
        print(f"{r['id']}  {(r.get('duration') or 0) / 1000:6.1f}s  {r['license']}  {r['title'][:50]}  โดย {r.get('creator')}")


def add(sound_id, name):
    d = json.load(_get(f"{API}{urllib.parse.quote(sound_id)}/"))
    if d["license"] not in ("cc0", "pdm"):
        raise SystemExit(f"สิทธิ์ {d['license']} ไม่ใช่ CC0/Public Domain ไม่ดาวน์โหลด")
    name = "".join(c for c in name if c.isalnum() or c in "-_") + ".mp3"
    SOUNDS.mkdir(exist_ok=True)
    (SOUNDS / name).write_bytes(_get(d["url"]).read())
    meta_file = SOUNDS / "sounds.json"
    meta = json.loads(meta_file.read_text(encoding="utf-8")) if meta_file.exists() else {}
    meta[name] = {k: d.get(k) for k in ("title", "creator", "license", "license_url", "foreign_landing_url")}
    meta_file.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"เพิ่มแล้ว: sounds/{name}  (ใช้เป็นเพลงได้ด้วย music=\"{name}\" ในไฟล์คลิป)")
