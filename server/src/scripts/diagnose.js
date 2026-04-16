import pool from '../config/database.js';

async function diagnose() {
    const client = await pool.connect();
    try {
        // 1. Check table columns
        const cols = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'test_attempts'
            ORDER BY ordinal_position
        `);
        console.log('COLUMNS:', cols.rows.map(r => r.column_name).join(', '));

        // 2. Count attempts
        const cnt = await client.query('SELECT COUNT(*) FROM test_attempts');
        console.log('TOTAL ATTEMPTS:', cnt.rows[0].count);

        // 3. Show all attempts with their stored question orders
        const attempts = await client.query(`
            SELECT 
                id,
                candidate_id,
                assessment_id,
                attempt_status,
                randomized_question_order,
                created_at
            FROM test_attempts
            ORDER BY created_at DESC
            LIMIT 20
        `);

        console.log('\nALL ATTEMPTS:');
        attempts.rows.forEach(r => {
            const order = r.randomized_question_order;
            const orderArr = Array.isArray(order) ? order : (typeof order === 'string' ? JSON.parse(order) : order);
            console.log(`  candidate: ${r.candidate_id.slice(0, 8)}... | status: ${r.attempt_status} | q_order: ${JSON.stringify(orderArr)}`);
        });

        // 4. Check candidates
        const cands = await client.query(`
            SELECT id, name, assessment_id, status FROM candidates ORDER BY created_at DESC LIMIT 10
        `);
        console.log('\nCANDIDATES:');
        cands.rows.forEach(r => console.log(`  ${r.id.slice(0, 8)}... | ${r.name} | status: ${r.status}`));

        // 5. Check assessment questions
        const aq = await client.query(`
            SELECT aq.assessment_id, COUNT(*) as q_count 
            FROM assessment_questions aq 
            GROUP BY aq.assessment_id
        `);
        console.log('\nASSESSMENT QUESTION COUNTS:');
        aq.rows.forEach(r => console.log(`  assessment: ${r.assessment_id.slice(0, 8)}... | questions: ${r.q_count}`));

    } catch (err) {
        console.error('ERROR:', err.message);
    } finally {
        client.release();
        await pool.end();
    }
}
diagnose();
