import { query } from './src/config/database.js';

async function audit() {
    try {
        const tables = ['assessments', 'questions', 'manager_assignments', 'users'];
        for (const table of tables) {
            const res = await query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = $1 
                ORDER BY column_name`,
                [table]
            );
            console.log(`\nTable: ${table}`);
            res.rows.forEach(row => {
                console.log(` - ${row.column_name}: ${row.data_type}`);
            });
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

audit();
