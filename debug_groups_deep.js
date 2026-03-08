const { MongoClient } = require('mongodb');

async function debugGroups() {
    const uri = "mongodb://localhost:27017";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('saas_db');
        const groups = await db.collection('worker_groups').find({}).toArray();
        const projects = await db.collection('projects').find({}).toArray();

        console.log(`Total Projects: ${projects.length}`);
        projects.forEach(p => console.log(`  Project: ${p.name} (id: ${p.id})`));

        console.log(`\nTotal Groups: ${groups.length}`);
        groups.forEach((g, i) => {
            console.log(`\nGroup ${i + 1}: ${g.name}`);
            console.log(`  project_id: "${g.project_id}" (Type: ${typeof g.project_id})`);
            const p = projects.find(pr => pr.id === g.project_id);
            console.log(`  Associated Project: ${p ? p.name : 'Unknown/None'}`);
        });

    } finally {
        await client.close();
    }
}

debugGroups().catch(console.error);
