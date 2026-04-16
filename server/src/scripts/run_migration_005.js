/**
 * Standalone script to apply migration 005 and verify the table exists.
 * Run with: node src/scripts/run_migration_005.js
 */
import pool from '../config/database.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function run() {
    const client = await pool.connect();
    try {
        console.log('🔄 Running migration 005...');

        // Check if table already exists
        const check = await client.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_name = 'test_attempts'
            ) AS exists
        `);

        if (check.rows[0].exists) {
            console.log('✅ test_attempts table already exists');
        } else {
            console.log('📄 Creating test_attempts table...');
            const sql = readFileSync(join(__dirname, '../../migrations/005_test_attempts_randomization.sql'), 'utf8');
            await client.query(sql);
            console.log('✅ Migration 005 applied successfully');
        }

        // Verify table structure
        const cols = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'test_attempts'
            ORDER BY ordinal_position
        `);
        console.log('\n📊 test_attempts columns:');
        cols.rows.forEach(r => console.log(`  ${r.column_name}: ${r.data_type}`));

        // Show existing attempts
        const attempts = await client.query('SELECT id, candidate_id, attempt_status, array_length(randomized_question_order::text::text[], 1) as q_count FROM test_attempts LIMIT 10');
        console.log(`\n📋 Existing attempts: ${attempts.rowCount}`);
        attempts.rows.forEach(r => console.log(`  ${r.id} | status: ${r.attempt_status}`));

    } catch (err) {
        console.error('❌ Error:', err.message);
        console.error(err.detail || '');
    } finally {
        client.release();
        await pool.end();
    }
}

run();
