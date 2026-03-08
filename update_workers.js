db = db.getSiblingDB("saas_db");

const firstNames = ['أحمد', 'محمد', 'علي', 'حسين', 'محمود', 'عمر', 'عبد الله', 'مصطفى', 'يوسف', 'ياسين', 'خالد', 'وليد', 'طارق', 'ماجد', 'سامي', 'رامي', 'حسن', 'عباس', 'سيف', 'مهند', 'باسم', 'نادر', 'فهد', 'سعد', 'مروان', 'سالم'];
const lastNames = ['العراقي', 'البصري', 'البغدادي', 'الشمري', 'الجبوري', 'الدليمي', 'التميمي', 'الخالدي', 'الكعبي', 'الموسوي', 'الحسيني', 'العبيدي', 'المحمداوي', 'الخفاجي', 'المالكي', 'الزبيدي', 'الجواهري'];
const roles = ['حداد', 'بناء', 'سباك', 'كهربائي'];

const workers = db.workers.find({}).toArray();
let updatedCount = 0;

for (let i = 0; i < workers.length; i++) {
    const worker = workers[i];
    const randomFirstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const randomLastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const randomName = `${randomFirstName} ${randomLastName}`;
    const randomRole = roles[Math.floor(Math.random() * roles.length)];
    const randomRate = Math.floor(Math.random() * (40 - 15 + 1) + 15) * 1000;

    db.workers.updateOne(
        { _id: worker._id },
        {
            $set: {
                name: randomName,
                role: randomRole,
                project_id: "720f88e8-44f4-42d0-ad93-472e3d0bd106",
                daily_rate: randomRate,
                status: "active"
            }
        }
    );
    updatedCount++;
}
print(`Updated ${updatedCount} workers with random names and roles.`);
