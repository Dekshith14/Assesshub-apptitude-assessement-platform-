import { query } from './src/config/database.js';

async function listAllRoles() {
    try {
        const res = await query(`
            SELECT id, name, tenant_id, is_system_role 
            FROM roles 
            ORDER BY name, tenant_id NULLS FIRST
        `);
        console.log('All Roles in DB:', JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

listAllRoles();
