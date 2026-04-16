import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

async function check() {
    try {
        const domains = await pool.query('SELECT name, slug FROM domains');
        console.log('Domains:', domains.rows);

        const sample = await pool.query('SELECT domain, domain_id FROM questions LIMIT 5');
        console.log('Questions (sample):', sample.rows);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

check();
