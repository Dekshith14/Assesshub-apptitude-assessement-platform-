import dotenv from 'dotenv';
dotenv.config();
import { query } from './src/config/database.js';

async function fixHierarchy() {
    try {
        const recruiterId = '46497a64-d013-4136-9ee0-3c4ab5c71c4f'; // miasan400@gmail.com
        const correctManagerId = '64b677a1-3511-4300-a551-532ad6b72e97'; // dekshith04@gmail.com
        const wrongManagerId = 'af10444c-8d31-4ca6-8d97-5e7534605eea'; // rohanvjobs@gmail.com

        console.log(`Fixing mismatched records for recruiter ${recruiterId}...`);

        // 1. Update domains
        const domainResult = await query(
            `UPDATE domains 
             SET created_by_manager_id = $1 
             WHERE recruiter_id = $2 
             AND created_by_manager_id = $3`,
            [correctManagerId, recruiterId, wrongManagerId]
        );
        console.log(`✅ Updated ${domainResult.rowCount} domains.`);

        // 2. Update questions
        const questionResult = await query(
            `UPDATE questions 
             SET created_by_manager_id = $1 
             WHERE created_by = $2 
             AND created_by_manager_id = $3`,
            [correctManagerId, recruiterId, wrongManagerId]
        );
        console.log(`✅ Updated ${questionResult.rowCount} questions.`);

    } catch (err) {
        console.error('❌ Fix failed:', err);
    } finally {
        process.exit(0);
    }
}

fixHierarchy();
