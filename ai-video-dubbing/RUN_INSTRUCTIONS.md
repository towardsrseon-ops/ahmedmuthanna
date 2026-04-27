# 🚀 تعليمات تشغيل منصة الدبلجة والترجمة بالذكاء الاصطناعي

## ✅ حالة التشغيل الحالية

المشروع **يعمل بنجاح** على المنفذات التالية:

- **الواجهة الأمامية (Frontend)**: http://localhost:3000
- **الواجهة الخلفية (Backend)**: http://localhost:5000

---

## 📋 المتطلبات المسبقة

### 1. Node.js (v18 أو أحدث)
```bash
node --version
```

### 2. FFmpeg (معالج الفيديو)
```bash
ffmpeg -version
```

### 3. MongoDB (قاعدة البيانات)
```bash
# للتثبيت على Ubuntu/Debian
sudo apt-get install -y mongodb-org

# أو استخدام Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

---

## 🔑 إعداد مفاتيح API

قبل استخدام النظام، يجب عليك الحصول على مفاتيح API من الخدمات التالية:

### 1. OpenAI API (للـ Speech-to-Text - Whisper)
- الموقع: https://platform.openai.com/api-keys
- احصل على مفتاح API وضعه في ملف `.env`

### 2. Google Translate API (للترجمة)
- الموقع: https://console.cloud.google.com/apis
- فعّل Cloud Translation API
- احصل على مفتاح API وضعه في ملف `.env`

### 3. ElevenLabs API (للـ Text-to-Speech)
- الموقع: https://elevenlabs.io/app/settings/api-keys
- احصل على مفتاح API وضعه في ملف `.env`

### 4. (اختياري) Gemini API
- الموقع: https://makersuite.google.com/app/apikey
- احصل على مفتاح API وضعه في ملف `.env`

---

## ⚙️ خطوات التشغيل

### الطريقة 1: التشغيل السريع (إذا كانت التبعيات مثبتة)

```bash
# Terminal 1 - تشغيل Backend
cd /workspace/ai-video-dubbing/backend
node server.js

# Terminal 2 - تشغيل Frontend
cd /workspace/ai-video-dubbing/frontend
npm run dev
```

### الطريقة 2: من الصفر

```bash
# تثبيت تبعيات Backend
cd /workspace/ai-video-dubbing/backend
npm install

# تثبيت تبعيات Frontend
cd /workspace/ai-video-dubbing/frontend
npm install

# تشغيل Backend
cd /workspace/ai-video-dubbing/backend
node server.js

# في نافذة جديدة، تشغيل Frontend
cd /workspace/ai-video-dubbing/frontend
npm run dev
```

### الطريقة 3: وضع التطوير (مع إعادة التشغيل التلقائي)

```bash
# Backend مع nodemon
cd /workspace/ai-video-dubbing/backend
npm run dev

# Frontend
cd /workspace/ai-video-dubbing/frontend
npm run dev
```

---

## 📁 هيكل المشروع

```
ai-video-dubbing/
├── backend/
│   ├── config/           # إعدادات قاعدة البيانات
│   ├── middleware/       # Middleware (Auth, etc.)
│   ├── models/           # Mongoose Models (User, Video)
│   ├── routes/           # API Routes (auth, video)
│   ├── services/         # خدمات AI (STT, TTS, Translation, Video)
│   ├── uploads/          # الفيديوهات المرفوعة
│   ├── output/           # الفيديوهات المعالجة
│   ├── .env              # متغيرات البيئة (API Keys)
│   ├── server.js         # نقطة الدخول الرئيسية
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/   # مكونات React (Dashboard, Login, etc.)
│   │   ├── context/      # Auth Context
│   │   ├── api.js        # Axios API calls
│   │   ├── App.jsx       # المكون الرئيسي
│   │   └── main.jsx      # نقطة الدخول
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── RUN_INSTRUCTIONS.md   # هذا الملف
```

---

## 🌐 نقاط الوصول للـ API

### الصحة (Health Check)
```
GET http://localhost:5000/api/health
```

### التسجيل
```
POST http://localhost:5000/api/auth/register
{
  "name": "أحمد محمد",
  "email": "ahmed@example.com",
  "password": "password123"
}
```

### تسجيل الدخول
```
POST http://localhost:5000/api/auth/login
{
  "email": "ahmed@example.com",
  "password": "password123"
}
```

### رفع فيديو للدبلجة
```
POST http://localhost:5000/api/video/upload
Headers: Authorization: Bearer <token>
FormData: {
  "video": <file>,
  "sourceLanguage": "en",
  "targetLanguage": "ar"
}
```

### حالة معالجة الفيديو
```
GET http://localhost:5000/api/video/:id
Headers: Authorization: Bearer <token>
```

### قائمة الفيديوهات
```
GET http://localhost:5000/api/video/list
Headers: Authorization: Bearer <token>
```

### حذف فيديو
```
DELETE http://localhost:5000/api/video/:id
Headers: Authorization: Bearer <token>
```

---

## 🔧 حل المشاكل الشائعة

### مشكلة: MongoDB غير متصل
```bash
# تأكد من تشغيل MongoDB
sudo systemctl start mongod

# أو تحقق من الاتصال
mongosh --eval "db.adminCommand('ping')"
```

### مشكلة: المنفذ مشغول
```bash
# قتل العملية على المنفذ 5000
lsof -ti:5000 | xargs kill -9

# قتل العملية على المنفذ 3000
lsof -ti:3000 | xargs kill -9
```

### مشكلة: FFmpeg غير مثبت
```bash
# Ubuntu/Debian
sudo apt-get update && sudo apt-get install -y ffmpeg

# macOS
brew install ffmpeg

# Windows (باستخدام Chocolatey)
choco install ffmpeg
```

### مشكلة: CORS Error
تأكد من أن `FRONTEND_URL` في ملف `.env` يشير إلى المنفذ الصحيح:
```
FRONTEND_URL=http://localhost:3000
```

---

## 🎯 كيفية الاستخدام

1. **افتح المتصفح**: اذهب إلى http://localhost:3000
2. **سجّل حساب جديد**: انقر على "Register" وأنشئ حسابك
3. **سجّل الدخول**: استخدم بريدك الإلكتروني وكلمة المرور
4. **ارفع فيديو**: اسحب وأفلت ملف الفيديو أو انقر للرفع
5. **اختر اللغات**: حدد اللغة المصدر واللغة الهدف (العربية افتراضياً)
6. **انتظر المعالجة**: شاهد شريط التقدم حتى يكتمل
7. **حمّل النتيجة**: حمّل الفيديو المدبلج الجديد

---

## 📊 ميزات النظام

✅ استخراج الصوت من الفيديو  
✅ تحويل الكلام إلى نص (Whisper API)  
✅ ترجمة النص إلى العربية (Google Translate)  
✅ توليد صوت عربي طبيعي (ElevenLabs)  
✅ دمج الصوت مع الفيديو (FFmpeg)  
✅ نظام تسجيل دخول كامل  
✅ لوحة تحكم للمستخدمين  
✅ دعم صيغ متعددة (MP4, MOV, MKV, AVI, WebM)  
✅ تتبع حالة المعالجة  
✅ تخزين محلي للفيديوهات  

---

## 🚀 النشر على الإنتاج

### Build Frontend
```bash
cd /workspace/ai-video-dubbing/frontend
npm run build
```

### تشغيل Backend في الإنتاج
```bash
cd /workspace/ai-video-dubbing/backend
NODE_ENV=production node server.js
```

### استخدام PM2 للإدارة
```bash
npm install -g pm2

pm2 start backend/server.js --name ai-dubbing-backend
pm2 save
```

---

## 📞 الدعم

للحصول على مساعدة إضافية، راجع الوثائق في كل ملف من ملفات المشروع.

**تم تطويره بواسطة: AI Video Dubbing Team**
