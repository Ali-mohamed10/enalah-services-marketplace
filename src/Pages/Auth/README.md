# نظام المصادقة - Authentication Module

## نظرة عامة

تم بناء نظام مصادقة كامل لمنصة "شركة إنالة الإدارية" باستخدام:

- React (مكونات وظيفية)
- Firebase Authentication (البريد الإلكتروني/كلمة المرور)
- Firestore (لحفظ بيانات المستخدمين)
- Tailwind CSS v4 (مع دعم RTL)
- MUI Icons

## الملفات والهيكل

```
src/
├── Components/Auth/
│   ├── AuthCard.jsx       # بطاقة حاوية لصفحات المصادقة
│   ├── AuthInput.jsx      # حقل إدخال قابل لإعادة الاستخدام
│   ├── AuthButton.jsx     # زر قابل لإعادة الاستخدام
│   └── FormError.jsx      # عرض رسائل الخطأ
├── Pages/Auth/
│   ├── SignIn.jsx         # صفحة تسجيل الدخول
│   ├── SignUp.jsx         # صفحة إنشاء حساب جديد
│   └── ForgetPassword.jsx # صفحة إعادة تعيين كلمة المرور
├── services/
│   └── authService.js     # خدمات Firebase Auth و Firestore
├── utils/
│   ├── firebaseErrors.js  # تحويل أخطاء Firebase إلى رسائل عربية
│   └── imageCompression.js # ضغط الصور قبل تحويلها إلى Base64
└── Firebase/
    └── firebase.config.jsx # إعدادات Firebase
```

## الميزات

### 1. تسجيل الدخول (Sign In)

- تسجيل الدخول بالبريد الإلكتروني وكلمة المرور
- إظهار/إخفاء كلمة المرور
- خيار "تذكرني"
- رابط لاستعادة كلمة المرور

### 2. إنشاء حساب جديد (Sign Up)

- الاسم الكامل
- البريد الإلكتروني
- كلمة المرور
- اسم المستخدم (يجب أن يكون فريداً)
- المسمى الوظيفي
- نوع المستخدم (بائع/مشتري)
- صورة الملف الشخصي (يتم ضغطها وتحويلها إلى Base64)

### 3. إعادة تعيين كلمة المرور

- إرسال رابط إعادة التعيين إلى البريد الإلكتروني

## إعداد Firebase

1. أنشئ ملف `.env.local` في جذر المشروع
2. أضف متغيرات البيئة التالية:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

3. في Firebase Console:
   - فعّل Authentication > Sign-in method
   - فعّل Email/Password
   - أنشئ مجموعة Firestore `users` مع القواعد المناسبة

## هيكل بيانات المستخدم في Firestore

```javascript
{
  fullName: string,
  email: string,
  jobTitle: string,
  userType: "seller" | "buyer",
  username: string, // يجب أن يكون فريداً
  profileImageBase64: string,
  createdAt: timestamp,
  updatedAt: timestamp
}
```

## القواعد والتحقق

- اسم المستخدم يجب أن يكون فريداً (يتم التحقق من Firestore)
- اسم المستخدم يجب أن يحتوي على أحرف إنجليزية وأرقام وشرطة سفلية فقط (`^[A-Za-z0-9_]+$`)
- كلمة المرور يجب أن تكون على الأقل 6 أحرف
- الصور يتم ضغطها قبل حفظها (أقصى عرض/ارتفاع: 800px)

## الروابط

- `/auth/signin` - تسجيل الدخول
- `/auth/signup` - إنشاء حساب جديد
- `/auth/forget-password` - إعادة تعيين كلمة المرور

## ملاحظات

- جميع الواجهات باللغة العربية مع دعم RTL كامل
- يتم تحويل جميع أخطاء Firebase إلى رسائل عربية واضحة
- المكونات قابلة لإعادة الاستخدام ومحسّنة للأداء باستخدام React.memo
- يتم استخدام React Hook Form للتحقق من النماذج
