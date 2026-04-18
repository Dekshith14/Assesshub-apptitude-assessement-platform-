import { query } from './src/config/database.js';

async function checkSchema() {
    try {
        const result = await query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'assessments'", []);
        console.log("Assessments columns:");
        result.rows.forEach(row => console.log(`- ${row.column_name}: ${row.data_type}`));
        
        const assessments = await query("SELECT title, available_from, available_until, expires_at FROM assessments ORDER BY created_at DESC LIMIT 5", []);
        console.log("\nLatest assessments data:");
        console.table(assessments.rows);
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

checkSchema();
