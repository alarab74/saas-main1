const { MongoClient } = require('mongodb');

async function inventory() {
    const uri = "mongodb://localhost:27017";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('saas_db');

        const groups = await db.collection('worker_groups').find({}).toArray();
        const projects = await db.collection('projects').find({}).toArray();
        const companies = await db.collection('companies').find({}).toArray();

        console.log(`\n--- PROJECTS ---`);
        projects.forEach(p => console.log(`[P] Name: ${p.name}, ID: ${p.id}, Company: ${p.company_id}`));

        console.log(`\n--- GROUPS ---`);
        if (groups.length === 0) {
            console.log("No groups found.");
        } else {
            groups.forEach((g, i) => {
                const project = projects.find(p => p.id === g.project_id);
                console.log(`[G] Group: ${g.name}`);
                console.log(`    ID: ${g.id}`);
                console.log(`    Project ID: "${g.project_id}" -> ${project ? project.name : "!!! UNLINKED !!!"}`);
                console.log(`    Company ID: ${g.company_id}`);
                console.log(`    Keys in document: ${Object.keys(g).join(', ')}`);
            });
        }

    } finally {
        await client.close();
    }
}

inventory().catch(console.error);
