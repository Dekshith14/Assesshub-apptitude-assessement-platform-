import { query } from './src/config/database.js';

async function checkPermissions() {
    try {
        console.log('Checking permissions...');
        const perms = await query('SELECT * FROM permissions');
        console.log('All Permissions:', perms.rows.map(p => p.code));

        const roles = await query('SELECT id, name FROM roles');
        console.log('All Roles:', roles.rows.map(r => r.name));

        const adminRoles = await query('SELECT id, name FROM roles WHERE name = $1', ['ADMIN']);
        if (adminRoles.rows.length > 0) {
            for (let adminRole of adminRoles.rows) {
                const rolePerms = await query(
                    `SELECT p.code FROM permissions p 
                     JOIN role_permissions rp ON p.id = rp.permission_id 
                     WHERE rp.role_id = $1`,
                    [adminRole.id]
                );
                console.log(`ADMIN Role (ID: ${adminRole.id}) Permissions:`, rolePerms.rows.map(r => r.code));
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkPermissions();
