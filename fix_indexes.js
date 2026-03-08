// إصلاح indexes
db.activity_logs.dropIndex("id_1");
db.employee_activity_logs.dropIndex("id_1");
db.audit_logs.dropIndex("id_1");
print("Done dropping indexes");
