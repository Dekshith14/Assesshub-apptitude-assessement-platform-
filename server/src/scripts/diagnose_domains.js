import { query } from '../config/database.js';

async function diagnose() {
    try {
        // 1. Check domain_id linkage
        console.log('\n=== DOMAIN_ID LINKAGE STATUS ===');
        const linkage = await query(`
            SELECT 
                q.domain_id IS NOT NULL as has_domain_id, 
                COUNT(*) as cnt 
            FROM questions q 
            GROUP BY (q.domain_id IS NOT NULL)
        `);
        linkage.rows.forEach(row => console.log(`  has_domain_id=${row.has_domain_id}, count=${row.cnt}`));

        // 2. Check domains table
        console.log('\n=== DOMAINS TABLE ===');
        const domains = await query(`SELECT id, name, slug, recruiter_id FROM domains ORDER BY name`);
        domains.rows.forEach(d => console.log(`  id=${d.id}, name=${d.name}, slug=${d.slug}, recruiter_id=${d.recruiter_id}`));

        // 3. Check sample questions domain vs domain_id
        console.log('\n=== SAMPLE QUESTIONS (first 5) ===');
        const sample = await query(`SELECT id, domain, domain_id, recruiter_id FROM questions LIMIT 5`);
        sample.rows.forEach(q => console.log(`  id=${q.id}, domain=${q.domain}, domain_id=${q.domain_id}, recruiter_id=${q.recruiter_id}`));

        // 4. Check assessment_questions
        console.log('\n=== ASSESSMENT_QUESTIONS STATUS ===');
        const aq = await query(`
            SELECT a.id, a.title, COUNT(aq.id) as question_count
            FROM assessments a
            LEFT JOIN assessment_questions aq ON a.id = aq.assessment_id
            GROUP BY a.id, a.title
            ORDER BY a.created_at DESC
            LIMIT 5
        `);
        aq.rows.forEach(r => console.log(`  assessment=${r.title}, questions_linked=${r.question_count}`));

    } catch (e) {
        console.error('Error:', e.message);
    }
    process.exit(0);
}

diagnose();
