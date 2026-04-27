import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function checkDomain() {
    try {
        const res = await query("SELECT id, email, domain_id FROM users WHERE email = 'madhu@xevyte.com'");
        console.table(res.rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkDomain();
