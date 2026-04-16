import { query } from './src/config/database.js';
try {
    const res = await query("SELECT id, title, share_token FROM assessments LIMIT 5");
    console.log(JSON.stringify(res.rows, null, 2));
    process.exit(0);
} catch (err) {
    console.error(err);
    process.exit(1);
}
