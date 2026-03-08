// حذف البيانات اليتيمة - تبقى فقط بيانات الشركة المسجلة
var validIds = db.companies.distinct("id");
print("الشركات الصالحة: " + JSON.stringify(validIds));

var collections = ["users", "projects", "workers", "expenses", "invoices", "worker_groups", "notes", "messages", "notifications", "activity_logs", "risks"];

collections.forEach(function (col) {
    var count = db[col].countDocuments({ company_id: { $nin: validIds } });
    if (count > 0) {
        db[col].deleteMany({ company_id: { $nin: validIds } });
        print("حذف " + count + " سجل من " + col);
    } else {
        print(col + ": لا توجد بيانات يتيمة");
    }
});

print("تم الانتهاء من التنظيف!");
