import { query } from './server/src/config/database.js';

async function checkUser(email) {
    try {
        const user = await query('SELECT * FROM users WHERE email = $1', [email]);
        if (user.rows.length === 0) {
            console.log(`User not found: ${email}`);
            return;
        }
        const userData = user.rows[0];
        console.log('User Record:', {
            id: userData.id,
            email: userData.email,
            tenant_id: userData.tenant_id,
            role_name: userData.role_name // If this is a column, which I don't think it is
        });

        const roles = await query(
            `SELECT r.name, ur.tenant_id as ur_tenant_id 
             FROM roles r
             JOIN user_roles ur ON r.id = ur.role_id
             WHERE ur.user_id = $1`,
            [userData.id]
        );
        console.log('User Roles:', roles.rows);

        const permissions = await query(
            `SELECT DISTINCT p.code
             FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             JOIN user_roles ur ON rp.role_id = ur.role_id
             WHERE ur.user_id = $1`,
            [userData.id]
        );
        console.log('User Permissions:', permissions.rows.map(p => p.code));
    } catch (e) {
        console.error(e);
    }
}

checkUser('healthwithamino@gmail.com');
