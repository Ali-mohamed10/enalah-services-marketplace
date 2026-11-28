# Marketplace Backend - CORS Fix

## المشكلة التي تم حلها

كان هناك خطأ CORS يمنع Frontend (على Firebase) من الوصول إلى Backend API (على Vercel):
```
Access to XMLHttpRequest has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
```

## التغييرات المطبقة

### 1. تحديث `server.js`
- إضافة إعدادات CORS مفصلة تسمح بالطلبات من:
  - `https://marketplace-be0c5.firebaseapp.com`
  - `https://marketplace-be0c5.web.app`
  - `http://localhost:3000` (للتطوير)
  - `http://localhost:5173` (للتطوير)
- السماح بجميع HTTP methods الضرورية (GET, POST, PUT, DELETE, OPTIONS)
- إضافة headers مطلوبة للـ PayTabs API

### 2. تحديث `vercel.json`
- إضافة CORS headers على مستوى Vercel
- ضمان معالجة preflight requests بشكل صحيح

### 3. تحديث `routes/paymentRoutes.js`
- إضافة OPTIONS handlers لكل route
- معالجة CORS preflight requests بشكل صريح

## خطوات Deploy على Vercel

### الطريقة 1: عبر Git (موصى بها)

1. **Commit التغييرات:**
```bash
git add .
git commit -m "Fix CORS issues for Firebase frontend"
git push
```

2. **Vercel سيقوم بـ deploy تلقائياً** إذا كان مربوط بـ GitHub/GitLab

### الطريقة 2: عبر Vercel CLI

1. **تثبيت Vercel CLI (إذا لم يكن مثبتاً):**
```bash
npm install -g vercel
```

2. **تسجيل الدخول:**
```bash
vercel login
```

3. **Deploy:**
```bash
vercel --prod
```

## التحقق من الحل

بعد الـ deploy، جرب الطلب من Frontend مرة أخرى. يجب أن يعمل بدون أخطاء CORS.

### اختبار سريع عبر cURL:
```bash
curl -X OPTIONS https://backend-marketplaces-c6yhepvgg-ali-mohamed10s-projects.vercel.app/api/create-payment \
  -H "Origin: https://marketplace-be0c5.firebaseapp.com" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: Content-Type" \
  -v
```

يجب أن ترى في الـ response:
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET,OPTIONS,PATCH,DELETE,POST,PUT
```

## ملاحظات مهمة

- **Environment Variables**: تأكد من أن `FRONTEND_URL` في `.env` على Vercel مطابق للـ URL الفعلي
- **Multiple Origins**: إذا كان لديك أكثر من frontend URL، أضفها في `allowedOrigins` array في `server.js`
- **Security**: في الإنتاج، يُفضل تحديد origins محددة بدلاً من `*` (wildcard)

## استكشاف الأخطاء

إذا استمرت المشكلة:

1. **تحقق من Vercel Logs:**
   - اذهب إلى Vercel Dashboard
   - اختر المشروع
   - اذهب إلى "Deployments" → اختر آخر deployment → "View Function Logs"

2. **تحقق من Environment Variables:**
   ```bash
   vercel env ls
   ```

3. **تحقق من Browser Console:**
   - افتح Developer Tools (F12)
   - تحقق من Network tab
   - ابحث عن OPTIONS request قبل POST request
