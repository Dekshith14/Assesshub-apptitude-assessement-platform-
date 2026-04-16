import { query } from './src/config/database.js';
import * as Domain from './src/models/Domain.js';

async function test() {
    try {
        const u = await query('SELECT id, tenant_id FROM users WHERE full_name = $1', ['M2']);
        if (u.rows.length === 0) throw new Error('M2 not found');

        const actorId = u.rows[0].id;
        const tenantId = u.rows[0].tenant_id;
        const roles = ['MANAGER'];
        const managerId = null;

        console.log(`--- Testing Domain.findDomainsRoleAware for M2 (${actorId}) ---`);
        const domains = await Domain.findDomainsRoleAware(actorId, tenantId, roles, managerId);

        domains.forEach(d => {
            console.log(`${d.name.padEnd(20)}: ${d.question_count}`);
        });

    } catch (err) {
        console.error(err);
    }
}

test();
