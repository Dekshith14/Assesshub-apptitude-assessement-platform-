import { verifyToken } from '../utils/jwtUtil.js';
import * as permissionService from './permissionService.js';

/**
 * Middleware to verify JWT and attach auth info to request
 */
export const requireAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }

        const token = authHeader.substring(7);
        const decoded = verifyToken(token);

        if (!decoded) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired token'
            });
        }

        // Resolve permissions from DB (not JWT)
        const { roles, permissions } = await permissionService.getUserRolesAndPermissions(decoded.userId, decoded.tenantId);

        // Attach to request as req.auth
        req.auth = {
            userId: decoded.userId,
            tenantId: decoded.tenantId,
            managerId: decoded.managerId,
            domainId: decoded.domainId,
            roles,
            permissions
        };

        // For backward compatibility if needed
        req.user = {
            userId: decoded.userId,
            tenantId: decoded.tenantId
        };

        next();
    } catch (error) {
        console.error('Auth Middleware Error:', error);
        return res.status(401).json({
            success: false,
            message: 'Authentication failed'
        });
    }
};
