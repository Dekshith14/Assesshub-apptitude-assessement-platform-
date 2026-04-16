import pool from '../config/database.js';

async function checkToken() {
    const client = await pool.connect();
    try {
        const token = 'f25b63ec6'; // from screenshot
        console.log(`Checking token prefix: ${token}...`);

        const res = await client.query(`
            SELECT id, name, share_token 
            FROM candidates 
            WHERE share_token LIKE '${token}%'
        `);

        if (res.rows.length > 0) {
            console.log('FOUND CANDIDATE:');
            console.log(JSON.stringify(res.rows[0], null, 2));

            // Checks attempts for this ID
            const att = await client.query(`
                SELECT * FROM test_attempts WHERE candidate_id = '${res.rows[0].id}'
            `);
            console.log('ATTEMPTS:', att.rows.length);
            if (att.rows.length > 0) {
                console.log('Attempt ID:', att.rows[0].id);
                console.log('Question Order:', att.rows[0].randomized_question_order);
            }
        } else {
            console.log('No candidate found with that token prefix.');
        }

    } catch (err) {
        console.error(err);
    } finally {
        client.release();
        await pool.end();
    }
}
checkToken();
