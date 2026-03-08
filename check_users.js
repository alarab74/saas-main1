const { MongoClient } = require('mongodb');

async function checkUsers() {
    const client = new MongoClient('mongodb://localhost:27017');
    try {
        await client.connect();
        const db = client.db('saas_db');

        console.log('--- Users ---');
        const users = await db.collection('users').find({}).toArray();
        console.log(JSON.stringify(users.map(u => ({ id: u.id, full_name: u.full_name, role: u.role, company_id: u.company_id })), null, 2));

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}

checkUsers();
