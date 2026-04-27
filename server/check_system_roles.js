import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function checkSystemRole() {
    try {
        console.log("--- SYSTEM ROLES ---");
        const res = await query(`
            SELECT r.id, r.name, r.tenant_id, r.is_system_role, p.code 
            FROM roles r 
            LEFT JOIN role_permissions rp ON r.id = rp.role_id 
            LEFT JOIN permissions p ON rp.permission_id = p.id 
            WHERE r.tenant_id IS NULL AND r.is_system_role = true
        `);
        console.table(res.rows);

        console.log("\n--- USER ROLES (SuperAdmin) ---");
        const userRoles = await query(`
            SELECT ur.user_id, ur.role_id, ur.tenant_id, r.name 
            FROM user_roles ur 
            JOIN roles r ON ur.role_id = r.id 
            WHERE r.name = 'SUPER_ADMIN'
        `);
        console.table(userRoles.rows);

    } catch (err) {
        console.error(err);
    } finally {
        process.exit(0);
    }
}

checkSystemRole();
