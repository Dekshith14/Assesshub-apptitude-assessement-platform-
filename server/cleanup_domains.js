import pool from './src/config/database.js';

async function cleanupDomains() {
    try {
        console.log('--- Cleaning up duplicate domains ---');

        // Find domains where recruiter has a specific one that matches a global one by slug
        const duplicates = await pool.query(`
            SELECT d1.id as recruiter_domain_id, d2.id as global_domain_id, d1.slug
            FROM domains d1
            JOIN domains d2 ON d1.slug = d2.slug
            WHERE d1.recruiter_id IS NOT NULL 
            AND d2.recruiter_id IS NULL
        `);

        console.log(`Found ${duplicates.rowCount} duplicate domains.`);

        for (const row of duplicates.rows) {
            console.log(`Processing duplicate for slug: ${row.slug}`);

            // 1. Update questions to point to the global domain ID instead of the recruiter specific one
            const updateQuestions = await pool.query(
                'UPDATE questions SET domain_id = $1 WHERE domain_id = $2',
                [row.global_domain_id, row.recruiter_domain_id]
            );
            console.log(`Updated ${updateQuestions.rowCount} questions.`);

            // 2. Delete the recruiter specific domain
            const deleteDomain = await pool.query(
                'DELETE FROM domains WHERE id = $1',
                [row.recruiter_domain_id]
            );
            console.log(`Deleted recruiter domain ${row.recruiter_domain_id}.`);
        }

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

cleanupDomains();
