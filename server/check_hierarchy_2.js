import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function checkData() {
    try {
        console.log("--- DOMAINS ---");
        const domains = await query("SELECT id, name, created_by_manager_id FROM domains");
        console.table(domains.rows);

        console.log("\n--- RECRUITER INFO ---");
        const recruiter = await query("SELECT id, email, manager_id FROM users WHERE email = 'miasan400@gmail.com'");
        console.table(recruiter.rows);

        console.log("\n--- MANAGER INFO ---");
        const managers = await query("SELECT id, email FROM users WHERE id IN (SELECT manager_id FROM users WHERE email = 'miasan400@gmail.com') OR id IN (SELECT created_by_manager_id FROM domains)");
        console.table(managers.rows);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkData();
