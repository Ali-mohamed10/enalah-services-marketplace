# CORS Quick Reference

## ما هو CORS؟

**CORS** (Cross-Origin Resource Sharing) هو آلية أمان في المتصفحات تمنع صفحات الويب من إجراء طلبات إلى نطاق مختلف عن النطاق الذي تم تحميل الصفحة منه.

## متى يحدث خطأ CORS؟

عندما:

- Frontend على `https://marketplace-be0c5.firebaseapp.com`
- Backend على `https://backend-marketplaces-xxx.vercel.app`
- المتصفح يرفض الطلب لأن النطاقات مختلفة

## كيف يعمل CORS؟

### 1. Preflight Request (OPTIONS)

قبل إرسال POST/PUT/DELETE، المتصفح يرسل OPTIONS request للتحقق من الصلاحيات:

```
OPTIONS /api/create-payment
Origin: https://marketplace-be0c5.firebaseapp.com
Access-Control-Request-Method: POST
Access-Control-Request-Headers: Content-Type
```

### 2. Server Response

السيرفر يجب أن يرد بـ:

```
Access-Control-Allow-Origin: https://marketplace-be0c5.firebaseapp.com
Access-Control-Allow-Methods: POST, GET, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

### 3. Actual Request

إذا كان الرد صحيح، المتصفح يرسل الطلب الفعلي (POST)

## الحل المطبق

### في `server.js`:

```javascript
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      "https://marketplace-be0c5.firebaseapp.com",
      "https://marketplace-be0c5.web.app",
      "http://localhost:3000",
    ];

    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
```

### في `vercel.json`:

```json
{
  "routes": [
    {
      "src": "/(.*)",
      "dest": "server.js",
      "headers": {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,OPTIONS,POST,PUT,DELETE",
        "Access-Control-Allow-Headers": "Content-Type, Authorization"
      }
    }
  ]
}
```

### في `paymentRoutes.js`:

```javascript
// معالجة OPTIONS requests بشكل صريح
router.options("/create-payment", (req, res) => {
  res.status(200).end();
});

router.post("/create-payment", paymentController.createPayment);
```

## اختبار CORS

### من Browser Console:

```javascript
fetch("https://backend-marketplaces-xxx.vercel.app/api/create-payment", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ test: "data" }),
})
  .then((res) => res.json())
  .then((data) => console.log(data))
  .catch((err) => console.error(err));
```

### من cURL:

```bash
# Test OPTIONS (preflight)
curl -X OPTIONS \
  https://backend-marketplaces-xxx.vercel.app/api/create-payment \
  -H "Origin: https://marketplace-be0c5.firebaseapp.com" \
  -H "Access-Control-Request-Method: POST" \
  -v

# Test POST
curl -X POST \
  https://backend-marketplaces-xxx.vercel.app/api/create-payment \
  -H "Origin: https://marketplace-be0c5.firebaseapp.com" \
  -H "Content-Type: application/json" \
  -d '{"test":"data"}' \
  -v
```

## Common CORS Headers

| Header                             | Purpose                          |
| ---------------------------------- | -------------------------------- |
| `Access-Control-Allow-Origin`      | النطاقات المسموح لها بالوصول     |
| `Access-Control-Allow-Methods`     | HTTP methods المسموحة            |
| `Access-Control-Allow-Headers`     | Headers المسموحة في الطلب        |
| `Access-Control-Allow-Credentials` | السماح بإرسال cookies            |
| `Access-Control-Max-Age`           | مدة cache للـ preflight response |

## Troubleshooting

### المشكلة: "No 'Access-Control-Allow-Origin' header"

**الحل:** تأكد من أن السيرفر يرسل header صحيح

### المشكلة: "CORS policy: credentials mode is 'include'"

**الحل:** أضف `credentials: true` في CORS options

### المشكلة: "Method not allowed"

**الحل:** أضف OPTIONS handler للـ route

### المشكلة: "Header not allowed"

**الحل:** أضف الـ header في `allowedHeaders` array

## Best Practices

1. **في Development:** استخدم `*` للسماح بجميع النطاقات
2. **في Production:** حدد النطاقات المسموحة بدقة
3. **Credentials:** استخدم `credentials: true` فقط عند الحاجة
4. **Caching:** استخدم `maxAge` لتقليل preflight requests
5. **Error Handling:** أضف error handling مناسب

## Resources

- [MDN CORS Guide](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [Express CORS Package](https://www.npmjs.com/package/cors)
- [Vercel CORS Configuration](https://vercel.com/docs/concepts/edge-network/headers#cors)
