# دليل رفع المشروع إلى GitHub

اتبع الخطوات التالية لرفع مشروعك إلى GitHub بشكل صحيح:

## الخطوة 1: إنشاء مستودع (Repository) جديد على GitHub
1. اذهب إلى [GitHub](https://github.com) وقم بتسجيل الدخول.
2. اضغط على زر **New** لإنشاء مستودع جديد.
3. قم بتسمية المستودع (مثلاً: `saas-management-system`).
4. اختر إذا كنت تريده **Public** (عام) أو **Private** (خاص).
5. **لا تقم** بإضافة README أو .gitignore أو License (لأننا نملكها بالفعل).
6. اضغط على **Create repository**.

## الخطوة 2: تهيئة Git في مشروعك المحلي
افتح نافذة PowerShell في مجلد المشروع وقم بتنفيذ الأوامر التالية:

```powershell
# 1. تهيئة المستودع المحلي
git init

# 2. إضافة جميع الملفات (سيتم تجاهل الملفات غير المهمة تلقائياً بفضل .gitignore)
git add .

# 3. حفظ التغييرات (Commit)
git commit -m "Initial commit: SaaS Management System with .NET Backend and React Frontend"

# 4. تغيير اسم الفرع الرئيسي إلى main
git branch -M main
```

## الخطوة 3: ربط المشروع بالـ GitHub
قم بنسخ رابط المستودع الذي أنشأته (ينتهي بـ `.git`) واستبدله في الأمر التالي:

```powershell
# استبدل [URL] بالرابط الذي نسخته
git remote add origin [https://github.com/alarab74/saas-management-system.git]

# مثال:
# git remote add origin https://github.com/username/project.git
```

## الخطوة 4: رفع الملفات
```powershell
git push -u origin main
```

---
> [!TIP]
> إذا واجهت مشكلة في الصلاحيات، قد يطلب منك GitHub تسجيل الدخول عبر المتصفح أو استخدام **Personal Access Token**.
