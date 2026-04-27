import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';
import * as permissionService from './src/rbac/permissionService.js';

async function testAllRoles() {
    try {
        const rolesToTest = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'RECRUITER', 'COLLABORATOR'];
        
        console.log("🚀 STARTING ROLE PERMISSION VALIDATION TEST\n");

        for (const roleName of rolesToTest) {
            console.log(`--- Testing Role: ${roleName} ---`);
            
            // 1. Find a user with this role
            const userRes = await query(`
                SELECT u.id, u.email, u.tenant_id, r.name as role_name
                FROM users u
                JOIN user_roles ur ON u.id = ur.user_id
                JOIN roles r ON ur.role_id = r.id
                WHERE r.name = $1
                LIMIT 1
            `, [roleName]);

            if (userRes.rows.length === 0) {
                console.warn(`⚠️ No user found for role ${roleName}. Skipping...`);
                continue;
            }

            const user = userRes.rows[0];
            console.log(`👤 User: ${user.email} (Tenant: ${user.tenant_id})`);

            // 2. Resolve permissions via service
            const { roles, permissions } = await permissionService.getUserRolesAndPermissions(user.id, user.tenant_id);
            console.log(`🔑 Resolved Roles: ${roles.join(', ')}`);
            console.log(`📝 Total Permissions: ${permissions.length}`);

            // 3. Test specific critical permissions
            const tests = [
                { perm: 'create_questions', label: 'Create Questions' },
                { perm: 'create_assessments', label: 'Create Assessments' },
                { perm: 'view_reports', label: 'View Reports' },
                { perm: 'manage_roles', label: 'Manage Roles' }
            ];

            tests.forEach(t => {
                const hasIt = permissions.includes(t.perm);
                const status = hasIt ? '✅ PASS' : '❌ FAIL';
                console.log(`   [${status}] ${t.label} (${t.perm})`);
            });
            console.log("\n");
        }

    } catch (err) {
        console.error('❌ Test execution failed:', err);
    } finally {
        process.exit(0);
    }
}

testAllRoles();
