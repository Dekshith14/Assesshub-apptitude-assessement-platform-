import { query } from './src/config/database.js';

async function checkPermissions() {
    try {
        console.log('Checking permissions...');
        const perms = await query('SELECT * FROM permissions WHERE code = $1', ['assign_roles']);
        console.log('Assign Roles Permission:', perms.rows);

        const roles = await query('SELECT id, name FROM roles WHERE name = $1', ['ADMIN']);
        console.log('Admin Roles:', roles.rows);

        if (roles.rows.length > 0) {
            const roleId = roles.rows[0].id;
            const rolePerms = await query(
                `SELECT p.code FROM permissions p 
                 JOIN role_permissions rp ON p.id = rp.permission_id 
                 WHERE rp.role_id = $1`,
                [roleId]
            );
            console.log('Admin Permissions:', rolePerms.rows.map(r => r.code));

            if (!rolePerms.rows.find(p => p.code === 'assign_roles')) {
                console.log('MISSING assign_roles for ADMIN!');
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkPermissions();
