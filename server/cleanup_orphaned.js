import { query } from './src/config/database.js';
async function cleanup() {
    try {
        const result = await query(
            "DELETE FROM questions WHERE (domain::text = 'logical_reasoning' OR domain = 'Logical Reasoning' OR domain = 'logical_reasoning') AND (domain_id IS NULL OR domain_id NOT IN (SELECT id FROM domains))"
        );
        console.log(`Deleted ${result.rowCount} orphaned Logical Reasoning questions.`);
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
}
cleanup();
