const companyId = '8fec79b4-901a-4f17-b7c2-c4e78a3172d3';
const projectId = '38ce4e64-ec50-440c-b830-27b867de2b2e';

function uuidv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0;
        const v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

const roles = [
    { name: 'سباك', count: 7 },
    { name: 'كهربائي', count: 6 },
    { name: 'بناء', count: 7 }
];

const names = [
    'أحمد محمد', 'علي حسن', 'عمر خالد', 'يوسف مصطفى', 'محمود إبراهيم',
    'حسن عبدالله', 'حسين علي', 'سعد فهد', 'طارق سامي', 'خالد زيد',
    'وليد جاسم', 'ياسر طلال', 'نايف مجيد', 'فارس كريم', 'سامر نبيل',
    'ماجد سعيد', 'عادل سالم', 'باسم كمال', 'نور الدين محمود', 'رامي وسام'
];

let nameIndex = 0;
const workers = [];
const groupMembers = { 'سباك': [], 'كهربائي': [], 'بناء': [] };

const now = new Date().toISOString();

for (const roleDef of roles) {
    for (let i = 0; i < roleDef.count; i++) {
        const workerId = uuidv4();
        const randomWage = Math.floor(Math.random() * 15 + 25) * 1000;

        workers.push({
            id: workerId,
            project_id: projectId,
            company_id: companyId,
            name: names[nameIndex++],
            role: roleDef.name,
            daily_rate: randomWage,
            joined_date: now.split('T')[0],
            status: 'active',
            phone: '07' + Math.floor(Math.random() * 900000000 + 100000000),
            skill_level: 'متوسط',
            created_at: new Date(),
            wage_active: true
        });

        groupMembers[roleDef.name].push(workerId);
    }
}

db.workers.insertMany(workers);
print("Inserted 20 workers.");

const groups = [
    {
        id: uuidv4(),
        project_id: projectId,
        company_id: companyId,
        name: 'فريق السباكة',
        description: 'مجموعة متخصصة في أعمال السباكة وتأسيس الأنابيب',
        members: groupMembers['سباك'],
        progress: 0,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
    },
    {
        id: uuidv4(),
        project_id: projectId,
        company_id: companyId,
        name: 'فريق الكهرباء',
        description: 'مجموعة التأسيسات الكهربائية',
        members: groupMembers['كهربائي'],
        progress: 0,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
    },
    {
        id: uuidv4(),
        project_id: projectId,
        company_id: companyId,
        name: 'فريق البناء',
        description: 'مجموعة البناء والتشييد',
        members: groupMembers['بناء'],
        progress: 0,
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
    }
];

db.worker_groups.insertMany(groups);
print("Inserted 3 groups.");
