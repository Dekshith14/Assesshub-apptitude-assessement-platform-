import { query } from './src/config/database.js';

async function cleanupRoles() {
    try {
        console.log('🔍 Checking for duplicate roles...');

        // Find duplicate names within the same tenant (or global)
        const res = await query(`
            WITH duplicates AS (
                SELECT name, tenant_id, ARRAY_AGG(id ORDER BY created_at ASC) as ids
                FROM roles
                GROUP BY name, tenant_id
                HAVING COUNT(*) > 1
            )
            SELECT * FROM duplicates
        `);

        if (res.rows.length === 0) {
            console.log('✅ No duplicates found.');
        } else {
            console.log(`🗑️ Found ${res.rows.length} duplicate role names. Cleaning up...`);
            for (const row of res.rows) {
                const [keepId, ...deleteIds] = row.ids;
                console.log(`- Role "${row.name}": Keeping ID ${keepId}, deleting ${deleteIds.length} duplicates.`);

                // IMPORTANT: Before deleting, we might need to update references in user_roles.
                // Redirect anyone pointing to the bad IDs to the good ID.
                for (const badId of deleteIds) {
                    await query('UPDATE user_roles SET role_id = $1 WHERE role_id = $2', [keepId, badId]);
                    await query('UPDATE role_permissions SET role_id = $1 WHERE role_id = $2', [keepId, badId]);
                    await query('DELETE FROM roles WHERE id = $1', [badId]);
                }
            }
            console.log('✨ Cleanup complete.');
        }
    } catch (err) {
        console.error('❌ Error during cleanup:', err);
    } finally {
        process.exit();
    }
}

cleanupRoles();
