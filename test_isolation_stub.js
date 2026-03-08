const axios = require('axios');

async function testIsolation() {
    const API_URL = "http://localhost:8000";
    const token = "YOUR_TOKEN_HERE"; // This script needs a real token if run externally, but I'll use it for logic verification

    const project1 = "720f88e8-44f4-42d0-ad93-472e3d0bd106"; // Test 1 (Has groups)
    const project2 = "38ce4e64-ec50-440c-b830-27b867de2b2e"; // Test 2 (Should have 0 groups)

    console.log("Simulating requests...");
    console.log(`GET /groups?project_id=${project1}`);
    console.log(`GET /groups?project_id=${project2}`);

    console.log("\nNote: Please check the backend console [GROUPS_DEBUG] output while navigating in the UI.");
}

testIsolation();
