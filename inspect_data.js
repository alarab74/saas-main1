const { MongoClient } = require('mongodb');

async function checkData() {
    const client = new MongoClient('mongodb://localhost:27017');
    try {
        await client.connect();
        const db = client.db('saas_db');

        console.log('--- Workers ---');
        const workers = await db.collection('workers').find({}).limit(5).toArray();
        console.log(JSON.stringify(workers, null, 2));

        console.log('\n--- Groups ---');
        const groups = await db.collection('worker_groups').find({}).limit(5).toArray();
        console.log(JSON.stringify(groups, null, 2));

        console.log('\n--- Projects ---');
        const projects = await db.collection('projects').find({}).limit(5).toArray();
        console.log(JSON.stringify(projects, null, 2));

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}

checkData();
