db = db.getSiblingDB('saas_db');
db.activity_logs.updateMany({}, { $set: { company_id: '8fec79b4-901a-4f17-b7c2-c4e78a3172d3', project_id: '720f88e8-44f4-42d0-ad93-472e3d0bd106' } });
db.employee_activity_logs.updateMany({}, { $set: { company_id: '8fec79b4-901a-4f17-b7c2-c4e78a3172d3' } });
db.audit_logs.updateMany({}, { $set: { company_id: '8fec79b4-901a-4f17-b7c2-c4e78a3172d3' } });
