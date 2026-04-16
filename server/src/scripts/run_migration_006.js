import pool from '../config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runMigration() {
    console.log('🔄 Running migration 006...');
    const sqlPath = path.join(__dirname, '../../migrations/006_enhanced_results.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    try {
        await pool.query(sql);
        console.log('✅ Results table enhanced successfully.');
    } catch (err) {
        if (err.message.includes('already exists')) {
            console.log('✅ Migration already applied.');
        } else {
            console.error('❌ Migration failed:', err.message);
        }
    }
    process.exit(0);
}

runMigration();
