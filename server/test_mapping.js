import { query } from './src/config/database.js';
import * as Assessment from './src/models/Assessment.js';

async function test() {
    const userId = '00000000-0000-0000-0000-000000000000'; // Dummy
    const tenantId = null;
    const roles = ['SUPER_ADMIN'];

    const assessments = await Assessment.findAssessmentsRoleAware(userId, tenantId, roles);
    const mapped = assessments.map(a => ({
        id: a.id,
        title: a.title,
        shareToken: a.share_token
    }));

    console.log('Sample Mapped Assessment:', mapped[0]);
    process.exit(0);
}

test();
