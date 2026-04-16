// fix_permissions.js - run with: node fix_permissions.js
import { query } from './src/config/database.js';

const PERMISSIONS_NEEDED = {
    'MANAGER': ['view_reports', 'manage_candidates', 'view_questions', 'create_assessments', 'assign_hierarchy'],
    'RECRUITER': ['create_questions', 'edit_questions', 'delete_questions', 'create_assessments', 'delete_assessments', 'manage_candidates', 'view_reports', 'view_questions'],
    'COLLABORATOR': ['create_assessments', 'view_questions', 'view_reports'],
    'ADMIN': ['manage_roles', 'create_questions', 'edit_questions', 'delete_questions', 'create_assessments', 'delete_assessments', 'view_reports', 'manage_candidates', 'assign_hierarchy', 'invite_users', 'view_questions'],
};

async function fixPermissions() {
    try {
        // 1. Show all roles
        const roles = await query("SELECT id, name, is_system_role FROM roles ORDER BY name", []);
        console.log('\n=== ALL ROLES ===');
        roles.rows.forEach(r => console.log(r));

        // 2. For each role, delete & re-insert permissions
        for (const [roleName, permCodes] of Object.entries(PERMISSIONS_NEEDED)) {
            const roleRows = await query("SELECT id FROM roles WHERE name = $1", [roleName]);
            if (roleRows.rows.length === 0) {
                console.log(`⚠️  Role ${roleName} not found, skipping.`);
                continue;
            }
            for (const { id: roleId } of roleRows.rows) {
                // Clear existing
                await query("DELETE FROM role_permissions WHERE role_id = $1", [roleId]);
                // Insert fresh
                for (const code of permCodes) {
                    const permRow = await query("SELECT id FROM permissions WHERE code = $1", [code]);
                    if (permRow.rows.length > 0) {
                        await query(
                            "INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
                            [roleId, permRow.rows[0].id]
                        );
                    } else {
                        console.warn(`  ⚠️ Permission code '${code}' not found in DB`);
                    }
                }
                console.log(`✅ Fixed ${roleName} (id: ${roleId}) → ${permCodes.length} permissions`);
            }
        }

        // 3. Verify
        const verify = await query(`
            SELECT r.name, array_agg(p.code ORDER BY p.code) as permissions
            FROM roles r
            LEFT JOIN role_permissions rp ON r.id = rp.role_id
            LEFT JOIN permissions p ON p.id = rp.permission_id
            WHERE r.name IN ('MANAGER','RECRUITER','COLLABORATOR','ADMIN')
            GROUP BY r.id, r.name
            ORDER BY r.name
        `, []);
        console.log('\n=== VERIFIED PERMISSIONS ===');
        verify.rows.forEach(r => console.log(`\n${r.name}:`, r.permissions));

        console.log('\n🚀 Done! Log out and back in to get a fresh session.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error:', err);
        process.exit(1);
    }
}

fixPermissions();
