import { query } from './src/config/database.js';

async function update() {
    try {
        const res = await query(`
            UPDATE users SET full_name = 'SuperAdmin' WHERE full_name = 'Super Admin'
        `);
        console.log('Updated rows:', res.rowCount);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

update();
