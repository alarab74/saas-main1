# نظام إدارة المشاريع - Enterprise Multi-Tenant SaaS v3.0.0

## المشكلة الأصلية
بناء تطبيق ويب باللغة العربية لإدارة المشاريع. التطبيق مصمم للمشرفين لمراقبة المشاريع.

## المتطلبات الأساسية

### 1. إدارة المشاريع
- ✅ تتبع تقدم المشاريع والمصروفات وعدد العمال ونسبة الإنجاز
- ✅ إدارة الفواتير لكل مشروع
- ✅ عزل بيانات كل مشروع

### 2. المدخلات الديناميكية
- ✅ إمكانية تعديل متغيرات المشروع مثل عدد العمال
- ✅ تتبع التاريخ والكمية

### 3. المستخدمون والصلاحيات
- ✅ نظام متعدد المستخدمين مع أدوار مختلفة:
  - مدير عام (General Manager)
  - مشرف مشروع (Project Supervisor)
  - مشرف عمل (Work Supervisor)
  - موظف (Employee)

### 4. نظام الاتصال
- ✅ نظام إشعارات داخلي
- ✅ نظام رسائل خاصة

### 5. النسخ الاحتياطي
- ✅ نسخ احتياطي يدوي (تصدير/استيراد)
- 🔜 نسخ احتياطي تلقائي (مستقبلي)

### 6. إدارة الملفات
- ✅ رفع وتخزين الملفات والصور لكل مشروع

### 7. الملاحظات الشخصية
- ✅ قسم ملاحظات خاص لكل مستخدم

### 8. العملة
- ✅ خيار اختيار بين الدولار والدينار العراقي

### 9. إدارة الشركة
- ✅ صفحة إدارة لتغيير اسم الشركة والشعار

### 10. نظام SaaS متعدد المستأجرين (Multi-Tenant)
- ✅ كل شركة لها بياناتها المعزولة بالكامل
- ✅ نظام أكواد التفعيل للتسجيل
- ✅ لوحة تحكم Super Admin لإدارة الشركات والأكواد
- ✅ نظام اشتراكات (تجريبي، شهري، سنوي)

### 11. ✅ Enterprise Architecture (جديد - 2026-02-15)
- ✅ **Multi-Tenant Isolation Middleware** - عزل كامل للبيانات
- ✅ **Audit Logging System** - تسجيل كل العمليات الحساسة
- ✅ **Centralized Error Handling** - معالجة أخطاء موحدة برسائل عربية
- ✅ **Configurable Environment Settings** - إعدادات متقدمة (pydantic-settings)
- ✅ **MongoDB Indexing** - 72 فهرس لأداء عالي
- ✅ **Connection Pooling** - 10-100 اتصال متزامن
- ✅ **Health Check Endpoints** - 4 نقاط للمراقبة
- ✅ **Security Headers** - 5 ترويسات أمان
- ✅ **Rate Limiting** - 100 طلب/دقيقة (للإنتاج)
- ✅ **System Metrics** - مراقبة CPU/Memory/Disk

---

## الهيكل التقني

### Backend
- **Framework:** FastAPI
- **Database:** MongoDB (Motor async driver)
- **Authentication:** JWT

### Frontend
- **Framework:** React
- **UI:** Shadcn/UI components
- **RTL Support:** Arabic language with right-to-left layout

### API Endpoints

#### Super Admin (يتطلب super_key)
- `POST /api/super-admin/activation-codes` - إنشاء كود تفعيل
- `GET /api/super-admin/activation-codes` - عرض الأكواد
- `GET /api/super-admin/companies` - عرض الشركات
- `GET /api/super-admin/stats` - إحصائيات النظام
- `PUT /api/super-admin/companies/{company_id}/subscription` - تحديث الاشتراك
- `GET /api/super-admin/system-metrics` - مقاييس النظام (CPU/Memory/Disk)
- `GET /api/super-admin/audit-logs` - سجل المراقبة
- `GET /api/super-admin/audit-logs/stats` - إحصائيات سجل المراقبة

#### Health Check (جديد)
- `GET /api/health` - فحص صحة أساسي
- `GET /api/health/detailed` - فحص مفصل (DB + System)
- `GET /api/health/ready` - جاهزية Kubernetes
- `GET /api/health/live` - حيوية Kubernetes
- `GET /api/metrics` - مقاييس التطبيق

#### Authentication
- `POST /api/auth/register-with-code` - تسجيل شركة جديدة بكود
- `POST /api/auth/register` - تسجيل مستخدم (للمدير العام فقط)
- `POST /api/auth/login` - تسجيل الدخول
- `GET /api/auth/me` - بيانات المستخدم الحالي
- `GET /api/auth/subscription` - معلومات الاشتراك

#### Projects, Workers, Expenses, Invoices, Messages, Notes, Files, etc.
- جميع النقاط تعمل مع عزل البيانات بـ `company_id`

---

## الملفات الرئيسية

### Backend (Enterprise Architecture - v3.0.0)
- `/app/backend/main.py` - تهيئة FastAPI مع Middleware
- `/app/backend/core/config.py` - إعدادات متقدمة (pydantic-settings)
- `/app/backend/core/database.py` - MongoDB مع Connection Pooling و 72 Index
- `/app/backend/core/security.py` - JWT محسّن مع Audit
- `/app/backend/core/middleware.py` - Request Context, Rate Limiting, Audit
- `/app/backend/core/exceptions.py` - استثناءات مخصصة
- `/app/backend/core/error_handlers.py` - معالجة أخطاء مركزية
- `/app/backend/core/audit.py` - نظام تسجيل الأحداث
- `/app/backend/core/tenant.py` - عزل Multi-Tenant
- `/app/backend/core/health.py` - فحص صحة النظام
- `/app/backend/models/` - نماذج البيانات
- `/app/backend/schemas/` - نماذج الطلبات
- `/app/backend/services/` - منطق الأعمال
- `/app/backend/routes/` - 12 ملف routes

### Frontend
- `/app/frontend/src/pages/` - صفحات الواجهة
- `/app/frontend/src/components/` - المكونات

---

## التقدم

### ✅ مكتمل (2026-02-04)
1. تطبيق كامل لإدارة المشاريع
2. نظام المصادقة (JWT)
3. نظام الرسائل والإشعارات
4. نظام الملاحظات
5. رفع الملفات
6. إعدادات الشركة (الشعار والاسم)
7. النسخ الاحتياطي اليدوي
8. **نظام Multi-Tenant SaaS:**
   - عزل البيانات بـ `company_id`
   - أكواد التفعيل
   - لوحة Super Admin
   - نظام الاشتراكات
9. **إدارة المستخدمين للمدير:**
   - إضافة مستخدمين جدد من خلال نموذج
   - تحديث صلاحيات المستخدمين
   - عرض إحصائيات المستخدمين
10. **إضافة شركة من Super Admin:**
    - نموذج إضافة شركة جديدة مع المدير
    - اختيار نوع الاشتراك (تجريبي/شهري/سنوي)
    - إنشاء حساب المدير تلقائياً
11. **تجديد الاشتراك:**
    - البحث السريع عن الشركات
    - تجديد الاشتراك بدون كود جديد
    - خيارات: تجريبي/شهري/سنوي أو عدد أيام مخصص
    - يمتد الاشتراك من تاريخ الانتهاء الحالي (إذا كان نشطاً)
12. **تغيير مفتاح Super Admin:**
    - تأكيد عبر البريد الإلكتروني (muhamed.alarab74@gmail.com)
    - رمز تأكيد من 6 أرقام صالح لـ 10 دقائق
    - المفتاح الجديد يُحفظ في قاعدة البيانات

### ✅ مكتمل (2026-02-05)
13. **كروبات العمل (Worker Groups):**
    - إنشاء كروبات للعمال تحت كل مشروع
    - إضافة وإزالة عمال من الكروبات
    - تعيين مشرف لكل كروب
    - إحصائيات الكروبات (عدد الكروبات، عمال في كروبات)
    - صلاحيات إدارة الكروبات للأدوار: مدير عام، مشرف مشروع، مشرف عمل
    - **API Endpoints:**
      - `GET /api/groups?project_id={id}` - عرض كروبات المشروع
      - `POST /api/groups` - إنشاء كروب
      - `DELETE /api/groups/{id}` - حذف كروب
      - `POST /api/groups/{id}/members/{worker_id}` - إضافة عامل
      - `DELETE /api/groups/{id}/members/{worker_id}` - إزالة عامل

### ✅ مكتمل (2026-02-06) - الدفعة الأولى
14. **تعديل المشاريع:**
    - نموذج تعديل كامل للمشروع (الاسم، الوصف، التاريخ، الميزانية، المصروف، الحالة)
    - زر تعديل في كارت المشروع
15. **نسبة الإنجاز للمدير العام:**
    - تحكم كامل بنسبة إنجاز المشروع (slider + input)
    - `PUT /api/projects/{id}/progress` - فقط للمدير العام
    - تسجيل النشاط في سجل المراقبة
16. **إدارة المستخدمين (حذف/تعليق):**
    - `PUT /api/users/{id}/suspend` - تعليق/تفعيل الحساب
    - `DELETE /api/users/{id}` - حذف المستخدم
    - `PUT /api/users/{id}/change-password` - تغيير كلمة المرور (للمدير العام فقط)
    - نافذة تأكيد قبل الحذف/التعليق
    - نافذة تغيير كلمة المرور مع تأكيد
    - عرض حالة المستخدم (نشط/معلق) في الجدول
    - عمود الحالة في صفحة إدارة المستخدمين
17. **عرض الملفات والصور:**
    - شبكة صور مصغرة في تفاصيل المشروع
    - قسم منفصل للمستندات
    - معاينة الصور بالنقر عليها
18. **وثائق الموظفين:**
    - قسم وثائق محسّن في تفاصيل الموظف
    - نافذة رفع وثيقة جديدة مع اختيار النوع
    - أنواع الوثائق: بطاقة هوية، جواز سفر، شهادة، عقد عمل، أخرى
    - تخزين الوثائق في قاعدة البيانات (Base64)
    - تحميل/عرض/حذف الوثائق
    - **API Endpoints:**
      - `POST /api/workers/{id}/upload-document` - رفع وثيقة
      - `GET /api/workers/{id}/documents` - قائمة الوثائق
      - `GET /api/workers/{id}/documents/{doc_id}/download` - تحميل وثيقة
      - `DELETE /api/workers/{id}/documents/{doc_id}/remove` - حذف وثيقة

19. **كود الدعم الفني:**
    - كود فريد لكل شركة (مثال: SC-D9E7TK)
    - يظهر في إعدادات الشركة مع زر نسخ
    - يظهر في قائمة الشركات في Super Admin
    - البحث بكود الدعم في Super Admin
    - **API Endpoint:**
      - `GET /api/company/info` - معلومات الشركة مع كود الدعم

### ✅ مكتمل (2026-02-15) - إعادة هيكلة الباك إند
20. **Clean Architecture Refactoring:**
    - تحويل `server.py` (~3000 سطر) إلى بنية معمارية نظيفة
    - هيكل الملفات الجديد:
      ```
      /app/backend/
      ├── core/         # الإعدادات واتصال قاعدة البيانات
      │   ├── config.py
      │   ├── database.py
      │   └── security.py
      ├── models/       # نماذج Pydantic لقاعدة البيانات
      │   ├── user.py, company.py, project.py
      │   ├── worker.py, finance.py, communication.py
      │   └── activity.py, drive.py
      ├── schemas/      # نماذج الطلبات والاستجابات
      │   ├── auth.py, user.py, company.py
      │   ├── project.py, worker.py
      │   ├── finance.py, communication.py
      ├── services/     # منطق الأعمال
      │   ├── activity_service.py
      │   └── drive_service.py
      ├── routes/       # تعريفات نقاط API
      │   ├── auth.py, users.py, projects.py
      │   ├── workers.py, groups.py, finance.py
      │   ├── communication.py, files.py
      │   ├── activities.py, company.py
      │   ├── drive.py, super_admin.py
      └── main.py       # تهيئة FastAPI
      ```
    - **نتائج الاختبار:** 100% (68/68 اختبار ناجح)
    - جميع الـ endpoints تعمل بشكل صحيح
    - عزل البيانات متعددة المستأجرين يعمل

### ✅ مكتمل (2026-02-16) - لوحة Super Admin المحسّنة v4.0
21. **نظام إدارة الشركات (Company Management System):**
    - عرض جميع الشركات المسجلة مع البحث والفلترة
    - عرض عدد المشاريع والمستخدمين والمخاطر لكل شركة
    - تعليق/تفعيل الشركات
    - حذف الشركات مع تأكيد
    - عرض تاريخ الإنشاء والأيام المتبقية

22. **لوحة الإحصائيات العامة (Global Statistics Dashboard):**
    - إجمالي الشركات والمشاريع والمستخدمين
    - إجمالي الاشتراكات النشطة
    - إجمالي المخاطر المفتوحة
    - إجمالي التعرض المالي من المخاطر
    - توزيع الاشتراكات وحالة المشاريع

23. **نظام إدارة الاشتراكات (Subscription Management System):**
    - ثلاث خطط: أساسي، احترافي، مؤسسي
    - ميزات كل خطة: حد المشاريع، حد المستخدمين، إدارة المخاطر، تحليلات متقدمة
    - تعيين/ترقية/تخفيض خطة الشركة
    - تحديد تاريخ الانتهاء
    - سجل تاريخ الاشتراكات

24. **نظام سجلات التدقيق (Audit Log System):**
    - تتبع: تسجيل الدخول، إنشاء المشاريع، إنشاء/تعديل المخاطر، تغيير الصلاحيات، تعليق الشركات
    - فلترة بالشركة والتاريخ ونوع الإجراء
    - ترجمة عربية لأنواع الإجراءات
    - إحصائيات سجلات التدقيق

    **API Endpoints الجديدة:**
    - `GET /api/admin/dashboard/summary` - إحصائيات لوحة التحكم
    - `GET /api/admin/companies` - قائمة الشركات مع فلترة
    - `PUT /api/admin/company/{id}/status` - تعليق/تفعيل شركة
    - `DELETE /api/admin/company/{id}` - حذف شركة
    - `GET /api/admin/subscriptions` - قائمة الاشتراكات
    - `GET /api/admin/subscriptions/plans` - خطط الاشتراك
    - `PUT /api/admin/company/{id}/subscription` - تحديث الاشتراك
    - `GET /api/admin/subscriptions/history` - سجل الاشتراكات
    - `GET /api/admin/audit-logs` - سجلات التدقيق مع فلترة
    - `GET /api/admin/audit-logs/summary` - إحصائيات السجلات
    - `GET /api/admin/audit-logs/action-types` - أنواع الإجراءات

    **نتائج الاختبار:** 100% (27/27 اختبار ناجح)

### 🔜 المهام القادمة (P1)
1. **رفع الملفات إلى Google Drive** - رفع ملفات المشاريع مباشرة إلى مجلد Google Drive
2. **وحدة المالية المحسّنة** - مصاريف المجموعات (إضافة/حذف/تعديل) + أنواع الأجور (يومي/مقطوعة)
3. **التقارير** - مالي + تقدم + تواريخ (اختيار المشروع)

### 📋 الدفعة الثالثة (P2)
1. **الرسائل الجماعية** - إرسال رسالة لمجموعة كاملة
2. **نظام الإشعارات** - في الواجهة الرئيسية مع عرض نوع الإشعار
3. **إدارة المخاطر** - تتبع المخاطر لكل مشروع مع التأثير المالي

### 📋 مهام مستقبلية (P3)
1. النسخ الاحتياطي التلقائي (Email/Google Drive)
2. ربط بوابة دفع (Stripe)
3. لوحة تحليلات المشاريع
4. تطبيق منطق الاشتراكات (حظر الوصول للحسابات المنتهية)

---

## بيانات الاختبار
- **Super Admin Key:** `ZIZI8814856zizi`
- **Test User (Groups):** `test@groups.com` / `test123`
- **Test User (Admin):** `admin@testcompany.com` / `Test123!`
- **Company:** شركة الاختبار

---

## نتائج الاختبار
- Backend: 100% (15/15 tests passed - Batch 1)
- Frontend: 100% (all pages functional)
- Multi-tenant isolation: Verified
- Batch 1 Features: 100% tested (Edit Project, Progress, User Management, Files Display)
