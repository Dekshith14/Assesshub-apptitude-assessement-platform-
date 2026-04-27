import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function checkPermissions() {
    try {
        const email = 'madhu@xevyte.com'; // Default Super Admin
        console.log(`Checking permissions for: ${email}`);

        const userRes = await query("SELECT id, tenant_id FROM users WHERE email = $1", [email]);
        if (userRes.rows.length === 0) {
            console.log("User not found.");
            return;
        }

        const { id, tenant_id } = userRes.rows[0];
        console.log(`User ID: ${id}, Tenant ID: ${tenant_id}`);

        // Get roles
        const rolesRes = await query(
            `SELECT r.id, r.name, ur.tenant_id 
             FROM roles r
             JOIN user_roles ur ON r.id = ur.role_id
             WHERE ur.user_id = $1`,
            [id]
        );
        console.log("Roles assigned to user:");
        console.table(rolesRes.rows);

        // Get permissions
        const permissionsRes = await query(
            `SELECT DISTINCT p.code
             FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             JOIN roles r ON rp.role_id = r.id
             JOIN user_roles ur ON r.id = ur.role_id
             WHERE ur.user_id = $1`,
            [id]
        );
        console.log("Permissions resolved for user:");
        console.table(permissionsRes.rows);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkPermissions();
