import * as Domain from '../models/Domain.js';

export const getDomains = async (req, res, next) => {
    try {
        const { userId: actorId, tenantId, roles, managerId } = req.auth;

        const domains = await Domain.findDomainsRoleAware(actorId, tenantId, roles, managerId);

        res.json({
            success: true,
            data: domains
        });
    } catch (error) {
        next(error);
    }
};

export const createDomain = async (req, res, next) => {
    try {
        const { name } = req.body;
        const { userId, tenantId, managerId } = req.auth;

        if (!name) {
            return res.status(400).json({ success: false, message: 'Domain name is required' });
        }

        // Generate slug from name
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

        // If the creator is a manager, they are the scope head. 
        // If they are a recruiter, their assigned manager is the scope head.
        const scopedManagerId = managerId || userId;

        const domain = await Domain.createDomain(name, slug, userId, tenantId, scopedManagerId);
        res.status(201).json({
            success: true,
            data: domain
        });
    } catch (error) {
        if (error.code === '23505') {
            return res.status(400).json({ success: false, message: 'Domain already exists' });
        }
        next(error);
    }
};

export const deleteDomain = async (req, res, next) => {
    try {
        const { id } = req.params;
        await Domain.deleteDomain(id);
        res.json({
            success: true,
            message: 'Domain deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

export const updateDomain = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, isActive } = req.body;
        const domain = await Domain.updateDomain(id, { name, is_active: isActive });
        res.json({
            success: true,
            data: domain
        });
    } catch (error) {
        next(error);
    }
};
