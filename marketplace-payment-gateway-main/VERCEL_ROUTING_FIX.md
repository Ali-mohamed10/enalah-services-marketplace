# حل مشكلة 404 على `/api/payout`

## المشكلة

عند محاولة الوصول إلى `/api/payout`، يظهر خطأ 404:

```
Cannot POST /api/payout
```

## السبب

Vercel يكتشف تلقائياً ملفات `api/` كـ Serverless Functions، لكن `vercel.json` كان يحتوي على `rewrites` توجه كل الطلبات إلى `server.js`، بما في ذلك `/api/*`.

## الحل

تم تحديث `vercel.json` لإزالة `rewrites` التي تتعارض مع Serverless Functions. الآن:

1. **Vercel يكتشف تلقائياً:**

   - `api/payout.js` → `/api/payout` Serverless Function
   - `server.js` → Express app (للـ routes الأخرى)

2. **الترتيب:**
   - `/api/payout` → Serverless Function (أولوية)
   - `/api/*` (أخرى) → Serverless Functions
   - `/` → Express server

## الخطوات التالية

1. **أعد نشر المشروع على Vercel:**

   ```bash
   vercel --prod
   ```

2. **تحقق من أن الملف موجود:**

   - تأكد من وجود `api/payout.js` في المشروع
   - تأكد من أن الملف يحتوي على الكود الصحيح

3. **اختبر الـ endpoint:**
   ```bash
   curl -X POST https://your-app.vercel.app/api/payout \
     -H "Content-Type: application/json" \
     -H "X-Server-Key: your_secret_key" \
     -d '{
       "withdrawId": "test_123",
       "sellerId": "seller_id",
       "amount": 100,
       "sellerBankInfo": {
         "fullName": "Test",
         "iban": "EG123456789012345678901234",
         "bankName": "Test Bank",
         "country": "EG"
       }
     }'
   ```

## ملاحظات مهمة

- **Serverless Functions** في Vercel تعمل تلقائياً بدون `rewrites`
- **Express server** يحتاج `rewrites` فقط للـ routes التي ليست `/api/*`
- تأكد من أن متغيرات البيئة (`PAYTABS_PROFILE_ID`, `PAYTABS_SERVER_KEY`, إلخ) مضبوطة في Vercel Dashboard

## إذا استمرت المشكلة

1. **تحقق من logs في Vercel Dashboard:**

   - اذهب إلى Deployment → Functions → `api/payout`
   - تحقق من الأخطاء

2. **تحقق من أن الملف موجود:**

   ```bash
   ls -la api/payout.js
   ```

3. **تحقق من الـ exports:**

   - تأكد من أن `api/payout.js` يصدر handler بشكل صحيح:

   ```javascript
   module.exports = async (req, res) => { ... }
   ```

4. **أعد نشر المشروع:**
   - قد تحتاج إلى إعادة نشر كاملة لحل مشاكل الـ caching
