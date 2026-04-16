import { query } from './src/config/database.js';

async function check() {
    try {
        const res = await query('SELECT * FROM domains');
        console.log('Domains:', JSON.stringify(res.rows, null, 2));

        const res2 = await query(`
            SELECT u.email, u.full_name, u.domain_id, d.name as domain_name
            FROM users u
            LEFT JOIN domains d ON u.domain_id = d.id
            WHERE u.email = 'madhu@xevyte.com'
        `);
        console.log('User Domain:', JSON.stringify(res2.rows, null, 2));
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

check();
