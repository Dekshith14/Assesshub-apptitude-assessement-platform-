import { query } from '../config/database.js';

async function test() {
    try {
        // Test the EXACT query the backend runs when domainId filter is sent
        const recruiterId = '78ea2998-d17a-4443-b416-d438fdaeda27';
        const domainId = '51201142-ea0c-49f1-87ee-19068faa635e'; // Arithmetic

        const r = await query(`
            SELECT COUNT(*) as cnt FROM questions q
            WHERE q.recruiter_id = $1 AND q.domain_id = $2
        `, [recruiterId, domainId]);
        console.log('Direct domain_id match:', r.rows[0].cnt);

        // Test with the new fallback query
        const r2 = await query(`
            SELECT COUNT(*) as cnt FROM questions q
            WHERE q.recruiter_id = $1 
            AND (q.domain_id = $2 OR (q.domain_id IS NULL AND q.domain = (SELECT slug FROM domains WHERE id = $2 LIMIT 1)))
        `, [recruiterId, domainId]);
        console.log('With fallback:', r2.rows[0].cnt);

    } catch (e) {
        console.error('Error:', e.message);
    }
    process.exit(0);
}

test();
