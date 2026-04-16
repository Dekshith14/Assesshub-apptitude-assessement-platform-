import { query } from './src/config/database.js';

async function checkUserPerms() {
    try {
        const email = 'deksith.m1404@gmail.com';
        const user = await query('SELECT id, tenant_id FROM users WHERE email = $1', [email]);

        if (user.rows.length === 0) {
            console.log(`User ${email} not found!`);
            return;
        }

        const userId = user.rows[0].id;
        const tenantId = user.rows[0].tenant_id;

        console.log(`User ID: ${userId}, Tenant ID: ${tenantId}`);

        const roles = await query(
            `SELECT r.id, r.name 
             FROM roles r
             JOIN user_roles ur ON r.id = ur.role_id
             WHERE ur.user_id = $1 AND ur.tenant_id = $2`,
            [userId, tenantId]
        );
        console.log('User roles:', roles.rows);

        if (roles.rows.length > 0) {
            const roleIds = roles.rows.map(r => r.id);
            const permissions = await query(
                `SELECT DISTINCT p.code
                 FROM permissions p
                 JOIN role_permissions rp ON p.id = rp.permission_id
                 WHERE rp.role_id = ANY($1)`,
                [roleIds]
            );
            console.log('User permissions:', permissions.rows.map(p => p.code));

            if (!permissions.rows.find(p => p.code === 'assign_roles')) {
                console.log('ERROR: user is missing assign_roles permission!');
            }
        }
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkUserPerms();
