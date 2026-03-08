const { MongoClient } = require('mongodb');

// Ensure this matches the database connection used by your application
const url = 'mongodb://localhost:27017';
const dbName = 'saas_db';

async function main() {
    const client = new MongoClient(url);

    try {
        await client.connect();
        console.log('Connected to MongoDB server');
        const db = client.db(dbName);

        const groupsCol = db.collection('worker_groups');
        const workersCol = db.collection('workers');

        const groups = await groupsCol.find({}).toArray();
        let totalRemoved = 0;

        console.log(`Scanning ${groups.length} groups for cross-project contamination...`);

        for (const group of groups) {
            if (!group.members || group.members.length === 0) continue;

            const validMembers = [];
            const invalidMembers = [];

            for (const workerId of group.members) {
                const worker = await workersCol.findOne({ id: workerId });

                // If worker doesn't exist anymore or their project_id doesn't match the group's project_id
                if (!worker) {
                    console.log(`  - Worker ${workerId} not found, removing from group ${group.name}`);
                    invalidMembers.push(workerId);
                } else if (worker.project_id !== group.project_id) {
                    console.log(`  - Worker ${worker.name} (${workerId}) belongs to project ${worker.project_id}, but group ${group.name} is in project ${group.project_id}. Removing...`);
                    invalidMembers.push(workerId);
                } else {
                    validMembers.push(workerId);
                }
            }

            if (invalidMembers.length > 0) {
                // Update the group's members array
                await groupsCol.updateOne(
                    { _id: group._id },
                    { $set: { members: validMembers } }
                );
                totalRemoved += invalidMembers.length;
            }
        }

        console.log(`Cleanup complete. Removed ${totalRemoved} invalid cross-project group memberships.`);

    } catch (err) {
        console.error(err);
    } finally {
        await client.close();
    }
}

main();
