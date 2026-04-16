import pool from './src/config/database.js';

async function checkMigration() {
    try {
        const domains = await pool.query('SELECT * FROM domains');
        console.log('Domains count:', domains.rowCount);
        console.log('Sample domain:', domains.rows[0]);

        const columnCheck = await pool.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'questions' AND column_name = 'domain_id'
        `);
        console.log('questions.domain_id exists:', columnCheck.rowCount > 0);

        const questionsWithDomainId = await pool.query('SELECT COUNT(*) FROM questions WHERE domain_id IS NOT NULL');
        console.log('Questions linked to domains:', questionsWithDomainId.rows[0].count);

        process.exit(0);
    } catch (err) {
        console.error('Migration check failed:', err.message);
        process.exit(1);
    }
}

checkMigration();
