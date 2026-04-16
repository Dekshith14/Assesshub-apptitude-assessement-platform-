import pool from './src/config/database.js';

async function listDomains() {
    try {
        const result = await pool.query('SELECT id, name, slug, recruiter_id FROM domains ORDER BY recruiter_id NULLS FIRST, name');
        console.log('DOMAINS_DATA:' + JSON.stringify(result.rows));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

listDomains();
