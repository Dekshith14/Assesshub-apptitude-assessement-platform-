import fs from 'fs';
import path from 'path';
import { query } from './src/config/database.js';

async function runMigration() {
    try {
        const sql = fs.readFileSync('./migrations/011_saas_consistency.sql', 'utf8');
        console.log('Running migration...');
        await query(sql);
        console.log('Migration successful!');
        process.exit(0);
    } catch (err) {
        console.error('Migration failed:', err);
        process.exit(1);
    }
}

runMigration();
