import pool from '../config/database.js';

// Force-reset all in_progress attempts for the test assessment
// so they get fresh shuffles on next page load
async function resetAttempts() {
    const client = await pool.connect();
    try {
        // Delete all non-completed attempts so they get regenerated with fresh shuffles
        const result = await client.query(`
            DELETE FROM test_attempts 
            WHERE attempt_status IN ('pending', 'in_progress')
            RETURNING id, candidate_id, attempt_status
        `);

        console.log(`✅ Deleted ${result.rowCount} active attempts. They will get fresh shuffles on next load.`);
        result.rows.forEach(r => {
            console.log(`  Deleted: ${r.id.slice(0, 8)}... | candidate: ${r.candidate_id.slice(0, 8)}... | was: ${r.attempt_status}`);
        });

        // Also reset candidate status back to pending so they can reload
        const cands = await client.query(`
            UPDATE candidates 
            SET status = 'pending', started_at = NULL
            WHERE status = 'in_progress'
            RETURNING id, name
        `);
        console.log(`\n✅ Reset ${cands.rowCount} candidates back to pending.`);
        cands.rows.forEach(r => console.log(`  Reset: ${r.name} (${r.id.slice(0, 8)}...)`));

    } catch (err) {
        console.error('ERROR:', err.message);
    } finally {
        client.release();
        await pool.end();
    }
}
resetAttempts();
