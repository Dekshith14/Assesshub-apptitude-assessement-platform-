import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pool from '../config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function runSecurityMigration() {
    try {
        console.log('🔄 Running security features migration...');

        const migrationPath = join(__dirname, '../../migrations/002_security_features.sql');
        const sql = readFileSync(migrationPath, 'utf8');

        await pool.query(sql);

        console.log('✅ Security migration completed successfully');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runSecurityMigration();
