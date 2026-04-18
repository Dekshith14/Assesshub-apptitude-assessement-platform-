import * as Assessment from '../models/Assessment.js';
import * as Question from '../models/Question.js';
import { query } from '../config/database.js';
import * as emailService from '../utils/emailService.js';

export const getAssessments = async (req, res, next) => {
    try {
        const { userId, tenantId, roles, managerId } = req.auth;

        // Implementation of specified HIERARCHY VISIBILITY LOGIC
        const assessments = await Assessment.findAssessmentsRoleAware(userId, tenantId, roles, managerId);

        res.json({
            success: true,
            data: assessments.map(a => ({
                id: a.id,
                title: a.title,
                description: a.description,
                durationMinutes: a.duration_minutes,
                questionsConfig: a.questions_config,
                thresholds: a.thresholds,
                shareToken: a.share_token,
                isActive: a.is_active,
                status: a.status,
                createdAt: a.created_at,
                updatedAt: a.updated_at,
                expiresAt: a.expires_at,
                availableFrom: a.available_from || null,
                availableUntil: a.available_until || null,
                securityConfig: a.security_config,
                instructions: a.instructions,
                creatorName: a.creator_name, // Frontend requirement
                creatorEmail: a.creator_email, // Frontend requirement
                creatorRole: a.created_by_role // Frontend requirement
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const getAssessment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');

        const assessment = await Assessment.findAssessmentById(id, isSuperAdmin ? null : tenantId);

        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        res.json({
            success: true,
            data: {
                id: assessment.id,
                title: assessment.title,
                description: assessment.description,
                durationMinutes: assessment.duration_minutes,
                questionsConfig: assessment.questions_config,
                thresholds: assessment.thresholds,
                securityConfig: assessment.security_config,
                shareToken: assessment.share_token,
                isActive: assessment.is_active,
                status: assessment.status,
                instructions: assessment.instructions,
                createdAt: assessment.created_at,
                updatedAt: assessment.updated_at,
                availableFrom: assessment.available_from || null,
                availableUntil: assessment.available_until || null,
                creatorName: assessment.creator_name
            }
        });
    } catch (error) {
        next(error);
    }
};

export const createAssessment = async (req, res, next) => {
    try {
        const { title, description, instructions, durationMinutes, questionsConfig, thresholds, securityConfig, questionIds, expiresAt } = req.body;
        const { userId, tenantId, roles, managerId } = req.auth;

        if (!title) {
            return res.status(400).json({
                success: false,
                message: 'Title is required'
            });
        }

        // Use primary role for tracking
        const primaryRole = roles[0] || 'RECRUITER';

        const assessment = await Assessment.createAssessment(
            userId,
            tenantId,
            primaryRole,
            title,
            description,
            durationMinutes || 60,
            questionsConfig || {},
            thresholds || { overall: 60 },
            securityConfig,
            managerId,
            expiresAt,
            instructions,
            req.body.availableFrom || null,
            req.body.availableUntil || null
        );

        // Assign questions if provided
        if (questionIds && Array.isArray(questionIds) && questionIds.length > 0) {
            await Assessment.assignQuestionsToAssessment(assessment.id, questionIds);
        }

        // REAL-TIME UPDATE (LIGHTWEIGHT): Insert into audit logs
        await query(
            `INSERT INTO audit_logs (actor_id, action, target_id, metadata)
             VALUES ($1, $2, $3, $4)`,
            [userId, 'ASSESSMENT_CREATED', assessment.id, JSON.stringify({ title, tenantId })]
        );

        res.status(201).json({
            success: true,
            data: {
                id: assessment.id,
                title: assessment.title,
                description: assessment.description,
                durationMinutes: assessment.duration_minutes,
                questionsConfig: assessment.questions_config,
                thresholds: assessment.thresholds,
                shareToken: assessment.share_token,
                isActive: assessment.is_active,
                status: assessment.status,
                expiresAt: assessment.expires_at,
                instructions: assessment.instructions,
                availableFrom: assessment.available_from || null,
                availableUntil: assessment.available_until || null,
                createdAt: assessment.created_at,
                updatedAt: assessment.updated_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const updateAssessment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');
        const { title, description, instructions, durationMinutes, isActive, status, securityConfig, expiresAt, availableFrom, availableUntil } = req.body;
        // #region agent log
        fetch('http://127.0.0.1:7732/ingest/16e67531-3ed4-47fa-ab85-13d213e24c55',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c8d619'},body:JSON.stringify({sessionId:'c8d619',runId:'pre-fix',hypothesisId:'H2',location:'assessmentController.js:updateAssessment:entry',message:'Assessment update payload received',data:{id,tenantId,isSuperAdmin,availableFrom,availableUntil,expiresAt,durationMinutes},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        const updates = {};
        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (instructions !== undefined) updates.instructions = instructions;
        if (durationMinutes !== undefined) updates.duration_minutes = durationMinutes;
        if (isActive !== undefined) updates.is_active = isActive;
        if (status !== undefined) updates.status = status;
        if (securityConfig !== undefined) updates.security_config = securityConfig;
        if (expiresAt !== undefined) updates.expires_at = expiresAt;
        if (availableFrom !== undefined) updates.available_from = availableFrom && availableFrom.trim() !== '' ? new Date(availableFrom).toISOString() : null;
        if (availableUntil !== undefined) updates.available_until = availableUntil && availableUntil.trim() !== '' ? new Date(availableUntil).toISOString() : null;
        // #region agent log
        fetch('http://127.0.0.1:7732/ingest/16e67531-3ed4-47fa-ab85-13d213e24c55',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c8d619'},body:JSON.stringify({sessionId:'c8d619',runId:'pre-fix',hypothesisId:'H2',location:'assessmentController.js:updateAssessment:normalized',message:'Assessment update normalized fields',data:{id,available_from:updates.available_from??'__not_set__',available_until:updates.available_until??'__not_set__',expires_at:updates.expires_at??'__not_set__'},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        console.log(`[AssessmentUpdate] ID: ${id}, Updates Received:`, JSON.stringify(updates, null, 2));

        const assessment = await Assessment.updateAssessment(id, isSuperAdmin ? null : tenantId, updates);
        // #region agent log
        fetch('http://127.0.0.1:7732/ingest/16e67531-3ed4-47fa-ab85-13d213e24c55',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c8d619'},body:JSON.stringify({sessionId:'c8d619',runId:'pre-fix',hypothesisId:'H2',location:'assessmentController.js:updateAssessment:result',message:'Assessment update DB response',data:{id,updated:!!assessment,available_from:assessment?.available_from||null,available_until:assessment?.available_until||null,expires_at:assessment?.expires_at||null},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        res.json({
            success: true,
            data: {
                id: assessment.id,
                title: assessment.title,
                description: assessment.description,
                expiresAt: assessment.expires_at,
                durationMinutes: assessment.duration_minutes,
                questionsConfig: assessment.questions_config,
                thresholds: assessment.thresholds,
                shareToken: assessment.share_token,
                isActive: assessment.is_active,
                status: assessment.status,
                instructions: assessment.instructions,
                availableFrom: assessment.available_from || null,
                availableUntil: assessment.available_until || null,
                createdAt: assessment.created_at,
                updatedAt: assessment.updated_at
            }
        });
    } catch (error) {
        next(error);
    }
};

export const deleteAssessment = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');

        const deleted = await Assessment.deleteAssessment(id, isSuperAdmin ? null : tenantId);

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        res.json({
            success: true,
            message: 'Assessment deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

export const getAssessmentQuestions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');

        const assessment = await Assessment.findAssessmentById(id, isSuperAdmin ? null : tenantId);
        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        const questions = await Assessment.getAssessmentQuestions(id);

        res.json({
            success: true,
            data: questions.map(q => ({
                id: q.id,
                domain: q.domain,
                questionText: q.question_text,
                options: q.options,
                correctAnswer: q.correct_answer,
                difficulty: q.difficulty,
                order: q.question_order
            }))
        });
    } catch (error) {
        next(error);
    }
};

export const assignQuestions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');
        const { questionIds } = req.body;

        if (!Array.isArray(questionIds)) {
            return res.status(400).json({
                success: false,
                message: 'Question IDs must be an array'
            });
        }

        const assessment = await Assessment.findAssessmentById(id, isSuperAdmin ? null : tenantId);
        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        await Assessment.assignQuestionsToAssessment(id, questionIds);

        res.json({
            success: true,
            message: 'Questions assigned successfully'
        });
    } catch (error) {
        next(error);
    }
};

export const sendAssessmentEmails = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { emails } = req.body;
        const { tenantId, roles } = req.auth;
        const isSuperAdmin = roles.includes('SUPER_ADMIN');

        if (!emails || !Array.isArray(emails) || emails.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Emails array is required'
            });
        }

        const assessment = await Assessment.findAssessmentById(id, isSuperAdmin ? null : tenantId);
        if (!assessment) {
            return res.status(404).json({
                success: false,
                message: 'Assessment not found or access denied'
            });
        }

        const sendPromises = emails.map(email =>
            emailService.sendAssessmentLinkEmail(email, assessment.title, assessment.share_token)
        );

        const results = await Promise.allSettled(sendPromises);
        const succeeded = results.filter(r => r.status === 'fulfilled').length;
        const failed = results.filter(r => r.status === 'rejected').length;
        // #region agent log
        fetch('http://127.0.0.1:7732/ingest/16e67531-3ed4-47fa-ab85-13d213e24c55',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'c8d619'},body:JSON.stringify({sessionId:'c8d619',runId:'pre-fix',hypothesisId:'H4',location:'assessmentController.js:sendAssessmentEmails:result',message:'Invitation email send outcome',data:{assessmentId:id,total:emails.length,succeeded,failed,rejections:results.filter(r=>r.status==='rejected').map(r=>String(r.reason?.message||r.reason||'unknown')).slice(0,3)},timestamp:Date.now()})}).catch(()=>{});
        // #endregion

        if (failed === emails.length) {
            return res.status(500).json({
                success: false,
                message: 'Failed to send all invitation emails'
            });
        }

        res.json({
            success: true,
            message: `Invitation emails: ${succeeded} sent successfully, ${failed} failed`
        });
    } catch (error) {
        next(error);
    }
};
