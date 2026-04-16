import { query } from '../config/database.js';

/**
 * Service to resolve user roles and permissions
 */

export const getUserRolesAndPermissions = async (userId, tenantId) => {
    try {
        // 1. Get user roles for this tenant
        const rolesResult = await query(
            `SELECT r.id, r.name 
             FROM roles r
             JOIN user_roles ur ON r.id = ur.role_id
             WHERE ur.user_id = $1 AND ur.tenant_id = $2`,
            [userId, tenantId]
        );

        const roles = rolesResult.rows;
        const roleIds = roles.map(r => r.id);

        if (roleIds.length === 0) {
            return { roles: [], permissions: [] };
        }

        // 2. Get permissions for these roles
        const permissionsResult = await query(
            `SELECT DISTINCT p.code
             FROM permissions p
             JOIN role_permissions rp ON p.id = rp.permission_id
             WHERE rp.role_id = ANY($1)`,
            [roleIds]
        );

        const permissions = permissionsResult.rows.map(p => p.code);

        return {
            roles: roles.map(r => r.name),
            permissions
        };
    } catch (error) {
        console.error('Error in getUserRolesAndPermissions:', error);
        throw error;
    }
};

export const hasPermission = (userPermissions, requiredPermission) => {
    return userPermissions.includes(requiredPermission) || userPermissions.includes('all');
};

export const hasRole = (userRoles, requiredRole) => {
    return userRoles.includes(requiredRole) || userRoles.includes('SUPER_ADMIN');
};
