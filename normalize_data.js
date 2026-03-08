const { MongoClient } = require('mongodb');

async function normalizeData() {
    const client = new MongoClient('mongodb://localhost:27017');
    try {
        await client.connect();
        const db = client.db('saas_db');
        const collections = ['projects', 'workers', 'worker_groups', 'users'];

        for (const colName of collections) {
            console.log(`Normalizing collection: ${colName}`);
            const collection = db.collection(colName);
            const cursor = collection.find({});

            while (await cursor.hasNext()) {
                const doc = await cursor.next();
                const updates = {};
                const unset = {};
                let hasChanges = false;

                // 1. Normalize keys to lowercase and ensure 'id' field
                for (const key in doc) {
                    const lowerKey = key.toLowerCase();
                    if (key !== lowerKey) {
                        updates[lowerKey] = doc[key];
                        unset[key] = "";
                        hasChanges = true;
                    }
                }

                // 2. Ensure 'id' field exists and matches _id if it's a string/UUID
                const finalId = updates.id || doc.id || doc._id;
                if (!doc.id && typeof finalId === 'string') {
                    updates.id = finalId;
                    hasChanges = true;
                }

                if (hasChanges) {
                    const updateOperation = { $set: updates };
                    if (Object.keys(unset).length > 0) {
                        updateOperation.$unset = unset;
                    }
                    await collection.updateOne({ _id: doc._id }, updateOperation);
                }
            }
        }
        console.log('Normalization complete!');
    } catch (err) {
        console.error('Error during normalization:', err);
    } finally {
        await client.close();
    }
}

normalizeData();
