import { query } from '../config/database.js';

export const createResult = async (candidateId, overallScore, domainScores, passed, stats = {}, submissionMode = 'manual') => {
    const {
        totalQuestions = 0,
        attemptedQuestions = 0,
        correctAnswers = 0,
        incorrectAnswers = 0,
        unansweredQuestions = 0
    } = stats;

    const result = await query(
        `INSERT INTO results (
            candidate_id, overall_score, domain_scores, passed, 
            total_questions, attempted_questions, correct_answers, 
            incorrect_answers, unanswered_questions, submission_mode
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [
            candidateId,
            overallScore,
            JSON.stringify(domainScores),
            passed,
            totalQuestions,
            attemptedQuestions,
            correctAnswers,
            incorrectAnswers,
            unansweredQuestions,
            submissionMode
        ]
    );
    return result.rows[0];
};

export const findResultByCandidateId = async (candidateId) => {
    const result = await query(
        `SELECT r.*, 
         (SELECT COUNT(*)::int FROM test_violations tv WHERE tv.candidate_id = r.candidate_id AND tv.violation_type = 'tab_switch') as tab_switch_count
         FROM results r WHERE r.candidate_id = $1`,
        [candidateId]
    );
    return result.rows[0];
};

/**
 * Fetch results and check tenant access via assessment
 */
export const findResultsByAssessmentIds = async (assessmentIds) => {
    if (assessmentIds.length === 0) return [];

    const result = await query(
        `SELECT r.*, c.name as candidate_name, c.email as candidate_email, c.completed_at, a.title as assessment_title,
         (SELECT COUNT(*)::int FROM test_violations tv WHERE tv.candidate_id = r.candidate_id AND tv.violation_type = 'tab_switch') as tab_switch_count
         FROM results r
         JOIN candidates c ON r.candidate_id = c.id
         JOIN assessments a ON c.assessment_id = a.id
         WHERE c.assessment_id = ANY($1)
         ORDER BY r.calculated_at DESC`,
        [assessmentIds]
    );
    return result.rows;
};

/**
 * Fetch detailed question-by-question responses for a candidate
 */
export const findDetailedResponsesByCandidateId = async (candidateId) => {
    const result = await query(
        `SELECT 
            q.question_text, 
            q.options, 
            q.correct_answer, 
            q.domain, 
            q.difficulty,
            r.selected_answer,
            r.answered_at,
            CASE WHEN r.selected_answer IS NULL THEN false ELSE true END as answered
         FROM candidates c
         JOIN assessment_questions aq ON c.assessment_id = aq.assessment_id
         JOIN questions q ON aq.question_id = q.id
         LEFT JOIN responses r ON r.question_id = q.id AND r.candidate_id = c.id
         WHERE c.id = $1
         ORDER BY aq.question_order ASC, q.created_at ASC`,
        [candidateId]
    );
    return result.rows.map(row => ({
        ...row,
        selected_answer: row.selected_answer === undefined ? null : row.selected_answer
    }));
};
