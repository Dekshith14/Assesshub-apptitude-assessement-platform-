import { query } from './src/config/database.js';

async function listUsers() {
    try {
        const res = await query(`
            SELECT u.id, u.email, u.full_name, u.tenant_id, r.name as role_name
            FROM users u
            LEFT JOIN user_roles ur ON u.id = ur.user_id
            LEFT JOIN roles r ON ur.role_id = r.id
        `);
        console.log('Users and Roles:', JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

listUsers();
