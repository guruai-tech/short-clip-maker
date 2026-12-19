# short-clip-maker

Skill สำหรับ Claude ที่ช่วยคุณทำคลิปสั้นแนวตั้ง 1080×1920 โดยไม่ต้องเขียนโค้ด
มีมาสคอตพูดครึ่งล่าง กราฟิกเคลื่อนไหวครึ่งบน ซับไทย เสียงพากย์ AI หรือเสียงอัดเอง เพลง เอฟเฟกต์ ปก และข้อความโพสต์

![ตัวอย่างภาพจากคลิป](docs/preview.jpg)

## ต้องมีอะไรบ้าง

- แอป Claude ([claude.com/download](https://claude.com/download)) แพ็กเกจ Pro ขึ้นไป ใช้แท็บ **Code**
- [Python](https://www.python.org/downloads/) 3.10–3.14 และ [Node.js](https://nodejs.org) รุ่น LTS
- คีย์ Gemini จาก [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- พื้นที่ว่างอย่างน้อย 3 GB

## ติดตั้ง

### วิธีง่าย: ให้ Claude ติดตั้ง

เปิดแท็บ Code แล้วพิมพ์

```
ติดตั้ง skill จาก https://github.com/teemer/short-clip-maker ให้หน่อย
เป็น skill ส่วนตัวของฉัน ที่ .claude/skills/short-clip-maker ในโฮมของฉัน
ถ้าเครื่องไม่มี git ให้ดาวน์โหลดเป็นไฟล์ zip แทน แล้วตรวจว่า SKILL.md อยู่ถูกที่
```

### ติดตั้งเอง

1. หน้า repo นี้ กดปุ่มเขียว **Code → Download ZIP** แล้วแตกไฟล์
2. เปลี่ยนชื่อโฟลเดอร์ `short-clip-maker-main` เป็น `short-clip-maker`
3. ย้ายไปไว้ที่
   - Windows: `C:\Users\<ชื่อคุณ>\.claude\skills\short-clip-maker`
   - Mac: `~/.claude/skills/short-clip-maker`

ข้างในโฟลเดอร์ต้องเห็น `SKILL.md` เลย ไม่ซ้อนอีกชั้น

## เริ่มใช้

สร้างโฟลเดอร์งานเปล่า (เช่น `C:\MyClips` อย่าไว้ใน OneDrive) เปิดในแท็บ Code แล้วพิมพ์

```
/short-clip-maker ตั้งสตูดิโอทำคลิปในโฟลเดอร์นี้ให้หน่อย
```

จากนั้นใส่คีย์ Gemini ในไฟล์ `.env` **ด้วยตัวเอง** (อย่าพิมพ์คีย์ลงแชต) แล้วลองสั่ง

```
/short-clip-maker ทำคลิปเรื่อง [หัวข้อ] ให้ [ใคร] ดู ตอนจบชวน [ทำอะไร] ขอดูบทก่อน
```

## ปรับเป็นสไตล์ของคุณ

มาสคอตที่ให้มาเป็นแค่ตัวอย่าง เปลี่ยนชื่อช่อง เสียง สี เพลง และมาสคอตเป็นของคุณได้ทั้งหมด

```
/short-clip-maker ช่วยฉันทำให้เป็นสไตล์ของตัวเอง ถามฉันทีละข้อ แล้วแนะนำว่าควรปรับอะไร
```

รายละเอียดอยู่ใน [references/customize.md](references/customize.md)

## ข้อควรรู้

- ห้ามส่งไฟล์ `.env` หรือคีย์ให้ใคร
- เสียง AI มีโควตาต่อวัน ปกแบบ AI วาดต้องเปิดการชำระเงินใน AI Studio
- [Remotion](https://www.remotion.dev/license) ใช้ฟรีสำหรับบุคคลและบริษัทไม่เกิน 3 คน
- เพลงและเอฟเฟกต์ที่ให้มาเป็น CC0 (รายชื่อใน `assets/studio/sounds/sounds.json`)
- ข้อมูล ราคา และรูปในคลิป คุณเป็นคนรับผิดชอบ ดูคลิปเต็มก่อนโพสต์ทุกครั้ง

---

คอร์สเรียน AI: [guruai.tech](https://guruai.tech/)
