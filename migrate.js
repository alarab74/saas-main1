// =============================================================
// Migration Script: Python → .NET Data Format
// تحويل جميع البيانات القديمة لتتوافق مع .NET
// =============================================================

// دالة تحويل string تاريخ إلى ISODate
function convertDateStr(val) {
    if (!val) return null;
    if (val instanceof Date) return val;
    if (typeof val === 'string') {
        var d = new Date(val);
        if (!isNaN(d.getTime())) return d;
    }
    return null;
}

// دالة تحديث حقل تاريخ إذا كان string
function fixDates(collection, dateFields) {
    var count = 0;
    db[collection].find().forEach(function (doc) {
        var updates = {};
        dateFields.forEach(function (field) {
            if (doc[field] && typeof doc[field] === 'string') {
                var d = convertDateStr(doc[field]);
                if (d) updates[field] = d;
            }
        });
        if (Object.keys(updates).length > 0) {
            db[collection].updateOne({ _id: doc._id }, { $set: updates });
            count++;
        }
    });
    return count;
}

print("=== بداية Migration ===");
print("");

// --- Companies ---
var n = fixDates('companies', ['subscription_start', 'subscription_end', 'created_at']);
print("companies: تم تحديث " + n + " سجل");

// --- Users ---
n = fixDates('users', ['created_at', 'updated_at']);
print("users: تم تحديث " + n + " سجل");

// --- Projects ---
// start_date و end_date تبقى strings (يستخدمها الـ frontend كـ string)
n = fixDates('projects', ['created_at', 'updated_at']);
print("projects: تم تحديث " + n + " سجل");

// --- Workers ---
n = fixDates('workers', ['created_at', 'wage_deactivated_at']);
// joined_date يبقى string لأن الـ frontend قد يتعامل معه كـ string
print("workers: تم تحديث " + n + " سجل");

// --- Expenses ---
n = fixDates('expenses', ['created_at', 'updated_at']);
// date يبقى string
print("expenses: تم تحديث " + n + " سجل");

// --- Invoices ---
n = fixDates('invoices', ['created_at', 'updated_at']);
// date يبقى string
print("invoices: تم تحديث " + n + " سجل");

// --- Worker Groups ---
n = fixDates('worker_groups', ['created_at', 'updated_at']);
print("worker_groups: تم تحديث " + n + " سجل");

// --- Notes ---
n = fixDates('notes', ['created_at', 'updated_at']);
print("notes: تم تحديث " + n + " سجل");

// --- Messages ---
n = fixDates('messages', ['created_at']);
print("messages: تم تحديث " + n + " سجل");

// --- Notifications ---
n = fixDates('notifications', ['created_at']);
print("notifications: تم تحديث " + n + " سجل");

// --- Activity Logs ---
n = fixDates('activity_logs', ['created_at']);
print("activity_logs: تم تحديث " + n + " سجل");

// --- Risks ---
n = fixDates('risks', ['created_at', 'updated_at', 'identified_date', 'review_date']);
print("risks: تم تحديث " + n + " سجل");

// --- Activation Codes ---
n = fixDates('activation_codes', ['created_at', 'used_at']);
print("activation_codes: تم تحديث " + n + " سجل");

// --- Audit Logs ---
n = fixDates('audit_logs', ['created_at']);
print("audit_logs: تم تحديث " + n + " سجل");

print("");
print("=== تم إنجاز Migration بنجاح! ===");

// التحقق من نتيجة الـ companies
var c = db.companies.findOne();
if (c) {
    print("");
    print("فحص الشركة الأولى بعد Migration:");
    print("  subscription_end type: " + (c.subscription_end instanceof Date ? "Date ✓" : typeof c.subscription_end + " ✗"));
    print("  created_at type: " + (c.created_at instanceof Date ? "Date ✓" : typeof c.created_at + " ✗"));
}
