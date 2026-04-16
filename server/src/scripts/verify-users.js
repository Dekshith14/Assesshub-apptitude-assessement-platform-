import pool from '../config/database.js';

async function verifyUsers() {
    try {
        const result = await pool.query('UPDATE users SET is_verified = true WHERE is_verified = false');
        console.log(`✅ Successfully verified ${result.rowCount} user(s).`);
        process.exit(0);
    } catch (error) {
        console.error('❌ Error verifying users:', error.message);
        process.exit(1);
    }
}

verifyUsers();
