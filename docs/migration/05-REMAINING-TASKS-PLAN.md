# خطة باقي تعديلات الهجرة — Firebase → Supabase

**التاريخ:** 2026-10-10  
**المشروع:** Enalah Marketplace (`tucgqsmcdavujexjbwcg`)  
**الغرض:** توثيق كل المهام المتبقية بعد قطع السياق، بترتيب تنفيذ واضح، بدون حذف Firebase قبل التحقق.

---

## 1) ملخص الوضع الحالي

| الطبقة | الحالة |
|--------|--------|
| SQL Schema + RLS + Storage + RPCs على Supabase | مكتمل ومطبّق على المشروع البعيد |
| سكربتات ترحيل Auth / Firestore / Storage | موجودة في `scripts/migration/*` — **لم تُشغَّل على الإنتاج** |
| طبقة الخدمات الأساسية (`firebaseService`, `chatService`, auth, storage, presence, hooks كثيرة) | محوّلة لـ Supabase |
| صفحات المجتمع / الملف / إنشاء الخدمة / جزء من الأدمن | محوّلة جزئياً |
| صفحات أدمن متبقية + Gateway + SEO/Cron | **ما زالت على Firebase** |
| نقل البيانات والملفات الحقيقية | **معلّق** |
| إزالة حزم Firebase من `package.json` | **ممنوع حتى التحقق النهائي** |

---

## 2) أولوية التنفيذ (P0 → P3)

```
P0  إصلاح كسر حالي + إنهاء SPA Firebase imports
P1  Gateway (مدفوعات / إشعارات / حملات / cron)
P2  تشغيل ترحيل البيانات + التحقق
P3  تنظيف Firebase + تحديث الإحصائيات + cutover إنتاج
```

---

## 3) المهام المتبقية — تفصيلي

### P0 — واجهة React (SPA)

#### T-01 — إصلاح `AdminCampaigns.jsx` (كسر جزئي)
- **المشكلة:** تم استبدال الـ import بـ `supabase` لكن استدعاءات `getCountFromServer(collection(db, ...))` ما زالت موجودة → الصفحة مكسورة.
- **العمل:** استبدال العدّ بـ:
  - `supabase.from("profiles").select("*", { count: "exact", head: true })`
  - نفس الشيء مع فلتر `user_type = seller|buyer`
- **ملف:** `src/Pages/Admin/AdminCampaigns.jsx`
- **Done when:** الصفحة تحمّل أعداد المستخدمين بدون أخطاء runtime.

#### T-02 — تحويل `AdminUsersPage.jsx`
- **ملفات:** `src/Pages/Admin/AdminUsersPage.jsx`
- **العمل:**
  - استبدال Firestore pagination (`startAfter` / `getCountFromServer` / `documentId in`) بـ Supabase `range` + `count`
  - فلترة: `verified_identity`, `role`, `user_type`
  - تحديث/حذف مستخدم عبر `profiles` + حذف خدماته من `services`
  - حذف المستخدم من Auth عبر gateway `admin-delete-user` (موجود جزئياً)
  - البحث المحلي/الكاش يبقى كما هو بعد جلب camelCase عبر `profileFromDb`
- **Done when:** قائمة المستخدمين، الفلاتر، التحميل المزيد، التحديث، والحذف تعمل على Supabase.

#### T-03 — تحويل `AdminVerification.jsx`
- **ملفات:** `src/Pages/Admin/AdminVerification.jsx`
- **جداول:**
  - `identity_verification_requests` + `identity_documents`
  - `service_verification_requests` + `services` + `profiles` + `notifications`
- **العمل:** اعتماد/رفض طلبات الهوية والخدمات؛ تحديث `profiles.verification_status` / `verified_identity`؛ نشر/رفض الخدمة؛ إشعار المستخدم.
- **ملاحظة:** لا يوجد عمود `verification_data` على `profiles` — البيانات على الطلب (`verification_data` JSONB) والوثيقة على `identity_documents.document_url`.
- **Done when:** مسار التوثيق كامل من الأدمن بدون Firebase.

#### T-04 — تحويل `AdminAllChatsTable.jsx`
- **ملفات:** `src/Components/Admin/AdminAllChatsTable.jsx`
- **جداول:** `chats`, `messages`
- **العمل:**
  - جلب آخر 100 محادثة مرتبة بـ `last_updated`
  - حذف رسالة من `messages` ثم تحديث `chats.last_message*`
  - الإبقاء على `subscribeToMessages` من `firebaseService` (أصلاً Supabase)
- **Done when:** مراقبة المحادثات وحذف الرسائل يعملان.

#### T-05 — مراجعة سريعة لملفات محوّلة حديثاً
- تأكيد عدم بقايا imports:
  - `PostDetails.jsx`, `PostItemBase.jsx`, `Profile.jsx`, `ChatPage.jsx`
  - `CompleteProfileModel.jsx`, `CreateService.jsx`, `ServiceForm.jsx`
  - `AdminCreateOrderPage.jsx`
- **Done when:** `rg "firebase/(firestore|auth|storage)" src --glob '!src/Firebase/**'` يعيد فقط الملفات في T-02..T-04 قبل إنهائها، ثم صفر بعدها (باستثناء `src/Firebase/*`).

#### T-06 — (اختياري لكن مفيد) عمود `verification_data` على `profiles`
- إن احتاجت الواجهة قراءة `user.verificationData` بعد الهجرة، أضف migration:
  ```sql
  ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS verification_data JSONB DEFAULT '{}'::jsonb;
  ```
- حدّث `profileMapper` + ملف SQL المحلي في `supabase/migrations/`.
- **بديل:** الاعتماد فقط على `identity_verification_requests` وعدم تخزينها على البروفايل.

---

### P1 — Payment Gateway + SEO backends

مرجع موحّد: `marketplace-payment-gateway-main/supabase.js` (`getSupabaseAdmin()`).

| ID | ملف | العمل |
|----|-----|--------|
| T-10 | `controllers/paymentController.js` | تحويل قراءة/كتابة الطلبات والرصيد والمحفظة إلى Supabase + RPCs المالية (`SECURITY DEFINER`) بدل Firestore transactions |
| T-11 | `api/payout.js` | طلبات السحب + تحديث الأرصدة عبر جداول/RPC Supabase |
| T-12 | `services/notificationService.js` | إدراج/تحديث `notifications` |
| T-13 | `api/send-campaign.js` + `api/resend-usage.js` | جمهور الحملة من `profiles`؛ سجل الحملات من `email_campaigns` |
| T-14 | `api/verify-email.js` + `api/send-email-verification.js` | تحديث `profiles.email_verified` عبر Admin client |
| T-15 | `api/notify-missing-service.js` | إشعارات طلبات الخدمة الناقصة |
| T-16 | `api/cron-remind-unanswered.js` | تذكيرات المحادثات غير المجابة من `chats`/`messages` |
| T-17 | `api/sitemap.js` + `api/prerender.js` | قراءة `services`/`profiles`/`posts` من Supabase |
| T-18 | `utils/idempotency.js` + `utils/logger.js` | تخزين idempotency/logs في جداول Supabase أو إبقاء dual-path مؤقت |
| T-19 | `scripts/send-buyer-negotiation-email.js` | نفس التحويل |
| T-20 | `api/send-password-reset.js` | إكمال المسار: تفضيل Supabase دائماً عند توفر المفاتيح؛ Firebase فقط كـ fallback صريح |
| T-21 | `admin-create-user.js` / `admin-delete-user.js` | التحقق من التكامل مع AuthContext/AdminUsersPage |

**Done when (P1):** لا يوجد `require("../firestore")` في مسارات الإنتاج الحرجة (مدفوعات، سحب، إشعارات، حملات)، مع dual-path اختياري خلف flag للـ rollback.

#### T-22 — Firebase Cloud Functions / SEO
- **ملف:** `functions/index.js` (+ أي `scripts/generate-sitemap.js`)
- **العمل:** إما نقل المنطق إلى gateway (`sitemap`/`prerender`) أو قراءة Supabase من Functions مؤقتاً؛ ثم تحديث Hosting rewrites.
- **Done when:** sitemap/prerender لا يعتمدان على Firestore في الإنتاج.

---

### P2 — ترحيل البيانات والملفات

اتبع `docs/migration/03-RUNBOOK.md`.

| ID | خطوة | سكربت |
|----|------|--------|
| T-30 | إعداد `scripts/migration/.env` (Firebase Admin + Supabase service role) | — |
| T-31 | تصدير مستخدمي Auth | `01-export-auth-users.js` |
| T-32 | استيراد Auth مع `$fbscrypt` / UUID v5 map | `02-import-auth-users.js` |
| T-33 | تصدير Firestore | `03-export-firestore.js` |
| T-34 | استيراد إلى Postgres | `04-import-firestore.js` |
| T-35 | نسخ Storage → Supabase buckets | `05-migrate-storage.js` |
| T-36 | التحقق | `06-validate.js` |
| T-37 | تعبئة إحصائيات الهجرة في `04-STATUS-AND-DELIVERABLES.md` و runbook | يدوي |

**قواعد أمان:**
- لا تحذف مشروع Firebase ولا تعطّل Auth/Firestore قبل نجاح T-36 + اختبار دخول حقيقي.
- خزّن تقارير التصدير/الاستيراد خارج git إن احتوت بيانات شخصية.

**Done when:** أعداد المستخدمين/المستندات/الملفات متطابقة ضمن هامش مقبول، وتسجيل الدخول بكلمة المرور القديمة أو مسار reset الموثّق يعمل.

---

### P3 — تنظيف و Cutover إنتاج

| ID | العمل |
|----|--------|
| T-40 | اختبار يدوي: تسجيل دخول، محفظة، شراء، تأكيد استلام، سحب، مجتمع، شات، أدمن توثيق |
| T-41 | `npm run build` + إصلاح أخطاء اللينت/البناء |
| T-42 | تحديث env الإنتاج: `VITE_SUPABASE_URL` + anon/publishable؛ gateway `SUPABASE_URL` + service role |
| T-43 | إزالة imports من `src/Firebase/*` runtime (إبقاء backup/restore كأدوات أرشيف أو نقلها لـ `scripts/legacy/`) |
| T-44 | إزالة اعتماديات `firebase` / `firebase-admin` من الواجهة بعد صفر imports |
| T-45 | تحديث `04-STATUS-AND-DELIVERABLES.md` إلى Complete + تاريخ cutover |
| T-46 | خطة إطفاء Firebase (بعد فترة مراقبة، ليس فوراً) |

---

## 4) ترتيب مقترح للتنفيذ (جلسات عمل)

### جلسة A — إغلاق SPA
1. T-01 AdminCampaigns  
2. T-04 AdminAllChatsTable  
3. T-02 AdminUsersPage  
4. T-03 AdminVerification  
5. T-05 grep نهائي + T-06 إن لزم  

### جلسة B — Gateway حرج
1. T-10 paymentController  
2. T-11 payout  
3. T-12 notifications  
4. T-20 / T-21 auth admin paths  

### جلسة C — Gateway ثانوي + SEO
1. T-13 … T-19  
2. T-22 functions/sitemap  

### جلسة D — بيانات
1. T-30 … T-37  

### جلسة E — إطلاق
1. T-40 … T-46  

---

## 5) قائمة تحقق سريعة (Checklist)

```
SPA
[x] T-01 AdminCampaigns counts (Supabase head count)
[x] T-02 AdminUsersPage (Supabase range pagination & filtering)
[x] T-03 AdminVerification (Supabase requests & profile verification)
[x] T-04 AdminAllChatsTable (Supabase messages delete & chat monitor)
[x] T-05 no firebase imports outside src/Firebase (Verified: 0 runtime imports)
[x] T-06 profiles.verification_data (Migrated remote + local SQL + profileMapper)

Gateway
[x] T-10 payments (Atomic RPCs: recharge_wallet, complete_order_and_credit_seller)
[x] T-11 payout (profiles balance check + approve_withdraw_request RPC)
[x] T-12 notifications (Supabase notifications table insert)
[x] T-13 campaigns / resend-usage (profiles query + email_campaigns logging)
[x] T-14 email verify (email_verifications + profiles.email_verified)
[x] T-15 notify-missing-service (profiles sellers query)
[x] T-16 cron reminders (Supabase chats & messages query & reminder updates)
[x] T-17 sitemap / prerender (Supabase services & profiles queries)
[x] T-18 idempotency / logger (withdraw_requests & payout_logs tables)
[x] T-19 negotiation email script (Supabase profiles query)
[x] T-20 password-reset preferred path (Supabase auth.admin generateLink recovery)
[x] T-21 admin create/delete user (Supabase auth.admin + profiles)
[x] T-22 Cloud Functions SEO (Verified: proxies to gateway prerender/sitemap, no Firestore)

Data
[ ] T-30 env ready (fill scripts/migration/.env with prod credentials)
[ ] T-31..T-36 migrate + validate (run migration scripts in order)
[ ] T-37 fill stats

Cutover
[ ] T-40 manual QA
[x] T-41 production build (npm run build passed successfully in 3m 8s)
[ ] T-42 prod env
[ ] T-43 archive Firebase helpers
[ ] T-44 remove firebase packages
[ ] T-45 status docs
[ ] T-46 decommission Firebase (later)
```

---

## 6) ملفات ما زالت تلمس Firebase الآن (مرجع grep)

**يجب تحويلها (runtime SPA):**
- `src/Pages/Admin/AdminUsersPage.jsx`
- `src/Pages/Admin/AdminVerification.jsx`
- `src/Components/Admin/AdminAllChatsTable.jsx`
- `src/Pages/Admin/AdminCampaigns.jsx` *(كسر جزئي — أولوية فورية)*

**تُترك مؤقتاً (أدوات legacy / إعداد):**
- `src/Firebase/config.js`
- `src/Firebase/firebaseLazy.js`
- `src/Firebase/backup.js`, `restore.js`, `migrateToStorage.js`

**Gateway ما زال على `firestore.js`:** انظر جدول P1 أعلاه.

---

## 7) ما لا يُفعل الآن

- حذف مشروع Firebase أو تعطيل Authentication/Firestore/Storage.
- Force-push أو تعديل git config.
- تشغيل سكربتات الترحيل بدون credentials صحيحة ونسخة احتياطية.
- إزالة حزمة `firebase` من الواجهة قبل انتهاء T-05 + T-40.

---

## 8) مراجع مرتبطة

- `docs/migration/01-AUDIT-AND-MAPPING.md` — خريطة البيانات والقواعد  
- `docs/migration/02-AUTH-PASSWORD-STRATEGY.md` — `$fbscrypt` + UUID map  
- `docs/migration/03-RUNBOOK.md` — خطوات التشغيل والـ rollback  
- `docs/migration/04-STATUS-AND-DELIVERABLES.md` — حالة التسليمات  
- `docs/migration/06-TESTING-PLAN.md` — خطة الاختبار و Exit criteria  
- `supabase/migrations/*` — المصدر الرسمي للـ schema  
- `scripts/migration/README.md` — تشغيل سكربتات النقل  

---

*آخر تحديث: عند إنهاء كل مهمة، حدّث الـ checklist أعلاه وسطّر الحالة في `04-STATUS-AND-DELIVERABLES.md`.*
