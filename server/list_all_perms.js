import { query } from './src/config/database.js';

async function listPermissions() {
    try {
        const result = await query('SELECT code FROM permissions');
        console.log('Permissions in DB:', result.rows.map(p => p.code).sort());
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

listPermissions();
