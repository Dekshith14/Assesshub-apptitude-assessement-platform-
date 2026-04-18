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
                availableFrom: a.available_from,
                availableUntil: a.available_until,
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
                availableFrom: assessment.available_from,
                availableUntil: assessment.available_until,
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
            req.body.availableFrom,
            req.body.availableUntil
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
                availableFrom: assessment.available_from,
                availableUntil: assessment.available_until,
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

        const updates = {};
        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;
        if (instructions !== undefined) updates.instructions = instructions;
        if (durationMinutes !== undefined) updates.duration_minutes = durationMinutes;
        if (isActive !== undefined) updates.is_active = isActive;
        if (status !== undefined) updates.status = status;
        if (securityConfig !== undefined) updates.security_config = securityConfig;
        if (expiresAt !== undefined) updates.expires_at = expiresAt;
        if (availableFrom !== undefined) updates.available_from = availableFrom;
        if (availableUntil !== undefined) updates.available_until = availableUntil;

        console.log(`[AssessmentUpdate] ID: ${id}, Updates Received:`, JSON.stringify(updates, null, 2));

        const assessment = await Assessment.updateAssessment(id, isSuperAdmin ? null : tenantId, updates);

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
                availableFrom: assessment.available_from,
                availableUntil: assessment.available_until,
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
            console.error(`[InviteError] Assessment ${id} not found for user ${req.auth.userId} (Tenant: ${tenantId}, SuperAdmin: ${isSuperAdmin})`);
            return res.status(404).json({
                success: false,
                message: `Assessment not found or access denied (ID: ${id})`
            });
        }

        // Send emails in background
        const sendPromises = emails.map(email => 
            emailService.sendAssessmentLinkEmail(email, assessment.title, assessment.share_token)
                .catch(err => console.error(`Failed to send assessment email to ${email}:`, err))
        );

        // We don't await all to prevent blocking, but we can await for initial success if needed
        // For now, let's just trigger them
        Promise.all(sendPromises);

        res.json({
            success: true,
            message: `Invitation emails sent to ${emails.length} recipients`
        });
    } catch (error) {
        next(error);
    }
};
