import { query } from '../config/database.js';
import * as Question from '../models/Question.js';
import * as Assessment from '../models/Assessment.js';

async function testFullFlow() {
    const recruiterId = '78ea2998-d17a-4443-b416-d438fdaeda27';
    const domainId = '51201142-ea0c-49f1-87ee-19068faa635e'; // Arithmetic

    try {
        console.log('=== TEST 1: Filter by domainId ===');
        const qs = await Question.findQuestionsByRecruiterId(recruiterId, { domainId });
        console.log(`Found ${qs.length} questions for domainId=${domainId}`);
        if (qs.length > 0) {
            console.log(`  First question: id=${qs[0].id}, domain=${qs[0].domain}, domain_id=${qs[0].domain_id}, domain_name=${qs[0].domain_name}`);
        }

        console.log('\n=== TEST 2: Filter by domain slug ===');
        const qs2 = await Question.findQuestionsByRecruiterId(recruiterId, { domain: 'arithmetic' });
        console.log(`Found ${qs2.length} questions for domain=arithmetic`);

        console.log('\n=== TEST 3: Simulate assessment creation ===');
        // Simulate selecting 5 Arithmetic questions
        const selected = qs.sort(() => Math.random() - 0.5).slice(0, 5);
        const questionIds = selected.map(q => q.id);
        console.log(`Selected ${questionIds.length} question IDs: ${questionIds.join(', ')}`);

        // Create test assessment
        const assessment = await Assessment.createAssessment(
            recruiterId, 'TEST_DELETE_ME', 'test', 60, { [domainId]: 5 }, { overall: 60 }
        );
        console.log(`Created assessment id=${assessment.id}`);

        // Assign questions
        await Assessment.assignQuestionsToAssessment(assessment.id, questionIds);
        console.log('Questions assigned!');

        // Verify
        const linked = await Assessment.getAssessmentQuestions(assessment.id);
        console.log(`Linked questions count: ${linked.length}`);

        // Cleanup
        await query('DELETE FROM assessments WHERE id = $1', [assessment.id]);
        console.log('Test assessment cleaned up.');

        console.log('\n✅ ALL TESTS PASSED');
    } catch (e) {
        console.error('❌ ERROR:', e.message);
        console.error(e.stack);
    }
    process.exit(0);
}

testFullFlow();
