// const axios = require('axios');

async function testApi() {
    const API_URL = 'http://localhost:5173/api'; // Adjust if proxying or direct
    // Actually, I should probably call the backend directly if possible, 
    // but I don't have the port. I'll assume 5000 or 5219 based on .NET defaults.
    // Let's check Program.cs or just guess.

    // Actually, I can use the Mongo driver directly to test the filter logic 
    // as it would be executed by the C# driver.
}

// Let's just use a node script to check the data in Mongo and simulate the query
const { MongoClient } = require('mongodb');

async function checkGroupsInMongo() {
    const uri = "mongodb://localhost:27017";
    const client = new MongoClient(uri);

    try {
        await client.connect();
        const db = client.db('saas_db');
        const collection = db.collection('worker_groups');

        console.log("--- ALL GROUPS ---");
        const allGroups = await collection.find({}).toArray();
        allGroups.forEach(g => console.log(`Group: Name=${g.name}, ProjectID=${g.project_id}`));

        if (allGroups.length > 0) {
            const firstProjectId = allGroups[0].project_id;
            console.log(`\n--- FILTERING BY ProjectID: ${firstProjectId} ---`);
            const filtered = await collection.find({ project_id: firstProjectId }).toArray();
            console.log(`Found ${filtered.length} groups for project ${firstProjectId}`);
            filtered.forEach(g => console.log(`Matched Group: Name=${g.name}`));
        }

    } finally {
        await client.close();
    }
}

checkGroupsInMongo().catch(console.error);
