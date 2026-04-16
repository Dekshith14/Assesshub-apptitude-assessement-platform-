import { query } from './src/config/database.js';

async function listUsers() {
    try {
        const users = await query('SELECT email FROM users');
        console.log('Emails:', users.rows.map(u => u.email).join(', '));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

listUsers();
