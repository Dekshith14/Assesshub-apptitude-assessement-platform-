import { query } from './src/config/database.js';

async function test() {
    try {
        const users = await query('SELECT id, full_name, tenant_id FROM users');
        console.log('--- User-wise question counts ---');
        for (const user of users.rows) {
            const countRes = await query('SELECT COUNT(*) FROM questions WHERE created_by_manager_id = $1', [user.id]);
            console.log(`${user.full_name.padEnd(20)} (${user.id}): ${countRes.rows[0].count}`);
        }

        const globalCount = await query('SELECT COUNT(*) FROM questions WHERE tenant_id IS NULL');
        console.log(`Global (tenant_id IS NULL): ${globalCount.rows[0].count}`);

        const tenantCount = await query('SELECT tenant_id, COUNT(*) FROM questions GROUP BY tenant_id');
        console.log('--- Tenant-wise question counts ---');
        tenantCount.rows.forEach(r => console.log(`${r.tenant_id}: ${r.count}`));

    } catch (err) {
        console.error(err);
    }
}

test();
