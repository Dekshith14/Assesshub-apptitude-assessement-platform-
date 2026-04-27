import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function checkPermission() {
    try {
        const res = await query("SELECT * FROM permissions WHERE code = 'create_questions'");
        console.table(res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkPermission();
