# ฉากทุกแบบ

## โครงไฟล์คลิป

```python
from clipkit import at, clip, cta, repo, row, scene

clip(
    id="my-clip",                 # ต้องตรงกับชื่อไฟล์ clips/my-clip.py  (a-z 0-9 ขีดกลาง)
    folder="ชื่อโฟลเดอร์ผลลัพธ์",
    title=["บรรทัดบน", "บรรทัด[[เน้น]]"],   # หัวเรื่องช่วงเปิดและบนปก บรรทัดละไม่เกิน ~18 ตัวอักษร
    theme="orange",               # pink orange blue green purple
    music="music_1.mp3",          # ไฟล์ใน sounds/
    cover="English description of the cover scene with the mascot",   # ใช้กับ cover --ai
    scenes=[ ... ],
    caption="ข้อความโพสต์", tags="#...", sources=["https://..."], note=None,
    endcard=True,                 # False = คลิปนี้ไม่ต่อท้ายโปรโมต
)
```

`scene(รหัส, แบบ, ข้อมูล, ประโยค1, ประโยค2, ..., tail=0.18)` โดยประโยค = `("บนจอ", "คำอ่าน")`
`tail` = เงียบท้ายฉาก (วินาที) รหัสฉากห้ามซ้ำ ใช้ตัวอังกฤษ

`at(i, k, sfx=None, to=None, **ข้อมูล)` เสียง sfx: `pop click typing success like impact sparkle riser`
ของที่พิมพ์ทีละตัวใส่ `to=(i, k)` บอกเวลาพิมพ์จบ

ชื่อไอคอนใช้แบบ PascalCase จาก lucide.dev/icons เช่น `Coffee` `ShoppingBag` `Lightbulb` `CircleCheck`

`stamp` (ใส่ได้ใน big, list, chat, file, browser, repo, compare, call, audio, upload, image):
`at(i, k, "impact", text="ป้ายใหญ่", tone="green")` ไม่ใส่ tone = สีแดง

## big — หัวข้อใหญ่ (เหมาะทำฮุก)

```python
scene("hook", "big", {"icon": "Coffee", "head": "กาแฟบ้าน\nก็[[หอม]]ได้", "size": 76,
                      "kicker": "ป้ายเล็กบนหัว", "sub": "บรรทัดรอง",
                      "chips": [at(1, 0.3, "pop", text="3 เคล็ดลับ", icon="Lightbulb")]}, p1, p2)
```
ต้องมี `head` ที่เหลือเลือกใส่

## list — รายการ 2–4 แถว

```python
scene("tips", "list", {"head": "3 เคล็ดลับ", "rows": [
    row("Bean", "บดก่อนชง", 0, 0.2, sub="คำอธิบายสั้น"),       # row(icon, text, i, k, tone, sub, sfx)
    row("Ban", "ห้ามใช้น้ำเดือดจัด", 1, 0.2, tone="no"),       # tone: plain ok no
], "foot": at(1, 0.7, "pop", text="สรุปท้าย")}, p1, p2)
```

## chat — แชตกับ AI หรือลูกค้า (จำลอง)

```python
scene("chat", "chat", {"app": "ชื่อแอป", "min": 460, "msgs": [
    at(0, 0.1, "typing", who="me", text="ข้อความฝั่งเรา", to=(0, 0.9)),
    at(1, 0.2, "pop", who="ai", text="ข้อความตอบ")]}, p1, p2)
```

## file — หน้าต่างข้อความ/คำสั่งพื้นดำ (โชว์ prompt ได้ดี)

```python
scene("prompt", "file", {"name": "คำสั่งที่ใช้", "lines": [
    at(0, 0.1, "typing", text="บรรทัดแรก", tone="head", to=(0, 0.9)),   # tone: head hi bad dim
    at(1, 0.2, "pop", text="บรรทัดต่อไป")]}, p1, p2)
```
บรรทัดละไม่เกิน ~40 ตัวอักษร

## browser — หน้าเว็บที่มีเมาส์ AI

```python
# แบบแถวผลลัพธ์
scene("web", "browser", {"url": "shop.example.com",
    "task": at(0, 0.1, "typing", text="เทียบราคาให้หน่อย", to=(0, 0.9)),
    "rows": [at(1, 0.1, "click", name="ร้าน A", value="120 บ."),
             at(1, 0.6, "click", name="ร้าน B", value="99 บ.", best=True)]}, p1, p2)
# แบบกรอกฟอร์ม
scene("form", "browser", {"url": "form.example.com",
    "fields": [at(0, 0.2, "typing", label="ชื่อ", value="สมชาย", to=(0, 0.9))],
    "button": at(1, 0.5, "click", text="ส่ง")}, p1, p2)
```

## flow — ขั้นตอนเรียงลง

```python
scene("flow", "flow", {"head": "3 ขั้น", "nodes": [
    at(0, 0.1, "pop", icon="Pencil", label="พิมพ์สั่ง"),
    at(0, 0.6, "pop", icon="Cpu", label="AI ทำ"),
    at(1, 0.3, "success", icon="Check", label="ได้คลิป", sub="พร้อมโพสต์")]}, p1, p2)
```

## compare — ก่อน/หลัง ซ้าย/ขวา

```python
scene("vs", "compare", {
    "left":  {"title": "ก่อน", "color": "#E5383B", "items": [at(0, 0.3, "pop", icon="Clock", text="ช้า")]},
    "right": {"title": "หลัง", "color": "#1FA35B", "items": [at(1, 0.3, "pop", icon="Zap", text="เร็ว")]}}, p1, p2)
```
ข้อความในช่องสั้นมาก (ไม่เกิน ~12 ตัวอักษร)

## image — รูปหรือคลิปของเราเอง

```python
scene("photo", "image", {"src": "menu.jpg", "head": "เมนูใหม่", "height": 500, "fit": "contain",
    "caption": at(1, 0.3, "pop", text="เริ่ม 45 บาท"), "cr": "ถ่ายเอง"}, p1, p2)
```
ไฟล์อยู่ใน `remotion/public/` รองรับ jpg png webp mp4 webm mov (คลิปเล่นแบบปิดเสียง) `fit`: contain เห็นทั้งภาพ / cover เต็มกรอบ
ใส่ `cr` เมื่อภาพเป็นของคนอื่น

## cta — ชวนคอมเมนต์

```python
cta("อยากได้[[สูตรเต็ม]]ไหม", "สูตร",
    ("[[คอมเมนต์]]คำว่า 'สูตร'", "คอมเมนต์คำว่า สูตร ไว้เลยครับ"),
    ("เดี๋ยว[[ตอบกลับ]]ให้", "เดี๋ยวตอบกลับให้ครับ"))
```
ต้องมีคนตอบคอมเมนต์จริง บอกผู้ใช้เรื่องนี้ด้วย

## repo — การ์ดโปรเจกต์ GitHub

```python
repo("owner", "name", "คำอธิบาย [[สั้นๆ]]",
     [("Star", "80k", 0, 0.7), ("Scale", "MIT", 1, 0.3)],     # (icon, text, i, k)
     ("npm install something", 1, 0.1, 0.9),                  # (คำสั่ง, i, เริ่ม, จบ)
     "github.com/owner/name", p1, p2)
```
จำนวนดาวและสัญญาอนุญาตต้องเปิดดูจากหน้าโปรเจกต์จริง

## quiz — ฟังแล้วทาย

```python
scene("quiz", "quiz", {"title": "เสียงไหนคือ AI", "options": [
    at(0, 0.3, "pop", icon="Bot", text="ก"), at(1, 0.3, "pop", icon="User", text="ข")]}, p1, p2)
```

## call — สายโทรเข้า

```python
scene("call", "call", {"caller": "เบอร์ไม่รู้จัก", "sub": "ตัวอย่าง",
    "bubbles": [at(1, 0.2, "pop", text="โอนเงินด่วน")], "stamp": at(1, 0.7, "impact", text="วางสายก่อน")}, p1, p2)
```

## audio — เครื่องเล่นเสียง

```python
scene("audio", "audio", {"title": "ฟังสรุป", "sub": "3 นาที",
    "lines": [at(0, 0.5, "pop", icon="Mic", text="ถาม"), at(1, 0.5, "pop", icon="Bot", text="ตอบ")]}, p1, p2)
```

## talk — บทสนทนาพร้อมคำแปล

```python
scene("talk", "talk", {"head": "แปลสด", "bubbles": [
    at(0, 0.2, "pop", lang="ไทย", text="สวัสดี", tr="Hello", tr_at=[1, 0.3], side="l")]}, p1, p2)
```

## upload — ใส่ไฟล์แล้วกดปุ่ม

```python
scene("up", "upload", {"title": "สมุดของฉัน",
    "files": [at(0, 0.3, "pop", icon="FileText", name="รายงาน.pdf")],
    "button": at(1, 0.4, "click", text="สร้างสรุป")}, p1, p2)
```
