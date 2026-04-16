import jwt from 'jsonwebtoken';
import { AUTH_CONFIG } from '../config/security.js';

/**
 * JWT Utility
 * Handles token generation and verification using centralized config.
 */
export const generateToken = (userId, tenantId, roleIds, managerId = null, domainId = null, tokenVersion = 1) => {
    try {
        if (!userId) {
            throw new Error('UserId is required to generate a token');
        }

        return jwt.sign(
            { userId, tenantId, roleIds, managerId, domainId, tokenVersion },
            AUTH_CONFIG.JWT_SECRET,
            { expiresIn: AUTH_CONFIG.JWT_EXPIRES_IN }
        );
    } catch (error) {
        console.error('Error generating JWT:', error.message);
        throw error;
    }
};

export const verifyToken = (token) => {
    try {
        if (!token) return null;
        return jwt.verify(token, AUTH_CONFIG.JWT_SECRET);
    } catch (error) {
        // Log error only if it's not an expiration error to keep logs clean
        if (error.name !== 'TokenExpiredError') {
            console.error('JWT Verification Error:', error.message);
        }
        return null;
    }
};

/**
 * Decode token without verification (useful for logging/debugging)
 */
export const decodeToken = (token) => {
    return jwt.decode(token);
};
