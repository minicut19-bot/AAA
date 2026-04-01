# OpeningAI 🎬

AI-powered opening hook generator — อัปโหลดวิดีโอ แล้วให้ AI วิเคราะห์ footage และสร้าง viral hook ให้

## วิธีติดตั้งและรัน

### ขั้นตอนที่ 1 — ติดตั้ง dependencies

```bash
npm install
```

### ขั้นตอนที่ 2 — ตั้งค่า API Key

แก้ไขไฟล์ `.env.local` และใส่ Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
```

ขอ API key ได้ที่: https://console.anthropic.com

### ขั้นตอนที่ 3 — รัน local

```bash
npm run dev
```

เปิด http://localhost:3000 ในเบราว์เซอร์

---

## Deploy บน Vercel (แนะนำ)

1. Push โค้ดขึ้น GitHub
2. ไปที่ https://vercel.com → Import repository
3. ใส่ Environment Variable: `ANTHROPIC_API_KEY`
4. กด Deploy — เสร็จ!

## Deploy บน Netlify

1. Push โค้ดขึ้น GitHub
2. ไปที่ https://netlify.com → Add new site → Import from Git
3. Build command: `npm run build`
4. Publish directory: `.next`
5. ใส่ Environment Variable: `ANTHROPIC_API_KEY`

---

## โครงสร้างโปรเจกต์

```
openingai/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts     ← Backend: รับ frames, เรียก Claude API
│   ├── page.tsx             ← Frontend: UI ทั้งหมด
│   ├── layout.tsx
│   └── globals.css
├── .env.local               ← ใส่ API key ที่นี่
├── package.json
└── README.md
```

## ฟีเจอร์

- 🎬 อัปโหลดวิดีโอ และดึง frame อัตโนมัติ
- 🔍 วิเคราะห์ trending hook patterns
- ✦ สร้าง hook 3 แบบจาก footage จริง
- 🌐 รองรับภาษาไทย / อังกฤษ
- 📱 Mobile-friendly UI
