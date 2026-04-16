/**
 * sweepExpiredAttempts.js
 * -----------------------
 * A standalone script to process all test attempts that have expired.
 * This ensures even if a candidate closes their tab and never comes back,
 * their result is calculated and status updated.
 *
 * Usage: node src/scripts/sweepExpiredAttempts.js
 * (Recommended: Add to crontab every 5 minutes)
 */

import { processAllExpiredTests } from '../controllers/testController.js';

async function runSweeper() {
    console.log(`[SWEEPER] Starting expiry check at ${new Date().toISOString()}...`);
    try {
        const count = await processAllExpiredTests();
        console.log(`[SWEEPER] Completed. Processed ${count} expired attempts.`);
    } catch (err) {
        console.error('[SWEEPER] Failed:', err);
    } finally {
        // Since the server might be long-running, if this is called as a script
        // we might need to close the pool if we were using a standalone one.
        // But here we rely on the controllers.
        process.exit(0);
    }
}

runSweeper();
