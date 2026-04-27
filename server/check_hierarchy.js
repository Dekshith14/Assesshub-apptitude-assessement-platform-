import dotenv from 'dotenv';
dotenv.config(); // Assuming it's run in the same dir as .env
import { query } from './src/config/database.js';

async function checkData() {
    try {
        console.log("--- DOMAINS ---");
        const domains = await query("SELECT id, name, recruiter_id, created_by_manager_id FROM domains ORDER BY created_at DESC LIMIT 10");
        console.table(domains.rows);

        console.log("\n--- QUESTIONS ---");
        const questions = await query("SELECT id, question_text, created_by, created_by_manager_id FROM questions ORDER BY created_at DESC LIMIT 10");
        console.table(questions.rows);

        console.log("\n--- USERS (RECRUITERS) ---");
        const recruiters = await query("SELECT id, email, full_name, manager_id FROM users WHERE id IN (SELECT recruiter_id FROM domains) OR id IN (SELECT created_by FROM questions)");
        console.table(recruiters.rows);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkData();
