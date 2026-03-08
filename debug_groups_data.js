const { MongoClient, ObjectId } = require('mongodb');

async function debugData() {
    const uri = "mongodb://localhost:27017";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('saas_db');

        console.log("--- PROJECTS ---");
        const projects = await db.collection('projects').find({}).toArray();
        projects.forEach(p => console.log(`Project: ID=${p.id}, _id=${p._id}, Name=${p.name}`));

        console.log("\n--- WORKERS ---");
        const workers = await db.collection('workers').find({}).toArray();
        workers.forEach(w => console.log(`Worker: ID=${w.id}, ProjectID=${w.project_id}, Name=${w.name}`));

        console.log("\n--- USERS ---");
        const users = await db.collection('users').find({}).limit(5).toArray();
        users.forEach(u => console.log(`User: ID=${u.id}, Name=${u.full_name}, Role=${u.role}`));

        console.log("\n--- WORKER GROUPS ---");
        const groups = await db.collection('worker_groups').find({}).toArray();
        groups.forEach(g => console.log(`Group: ID=${g.id}, ProjectID=${g.project_id}, Name=${g.name}, Members=${JSON.stringify(g.members)}`));

    } finally {
        await client.close();
    }
}

debugData().catch(console.error);
