"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../database/prisma"));
const auth_1 = require("../middleware/auth");
const validation_1 = require("../utils/validation");
const auth_2 = require("../utils/auth");
const router = (0, express_1.Router)();
// Get current user profile (protected)
router.get('/profile', auth_1.authenticateToken, async (req, res) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                username: true,
                firstName: true,
                lastName: true,
                role: true,
                isActive: true,
                emailVerified: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true
            }
        });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found',
                timestamp: new Date()
            });
        }
        const response = {
            success: true,
            data: { user },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error getting user profile:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Update user profile (protected)
router.patch('/profile', auth_1.authenticateToken, async (req, res) => {
    try {
        const { error, value } = (0, validation_1.validateUpdateUserProfile)(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { firstName, lastName, username } = value;
        // Check if username is already taken by another user
        if (username) {
            const existingUser = await prisma_1.default.user.findFirst({
                where: {
                    username,
                    id: { not: req.user.id }
                }
            });
            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    error: 'Username already taken',
                    timestamp: new Date()
                });
            }
        }
        const updatedUser = await prisma_1.default.user.update({
            where: { id: req.user.id },
            data: {
                firstName: firstName !== undefined ? firstName : undefined,
                lastName: lastName !== undefined ? lastName : undefined,
                username: username !== undefined ? username : undefined
            },
            select: {
                id: true,
                email: true,
                username: true,
                firstName: true,
                lastName: true,
                role: true,
                isActive: true,
                emailVerified: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true
            }
        });
        const response = {
            success: true,
            data: { user: updatedUser },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error updating user profile:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Change password (protected)
router.patch('/change-password', auth_1.authenticateToken, async (req, res) => {
    try {
        const { error, value } = (0, validation_1.validateChangePassword)(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { currentPassword, newPassword } = value;
        // Get user with password
        const user = await prisma_1.default.user.findUnique({
            where: { id: req.user.id }
        });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found',
                timestamp: new Date()
            });
        }
        // Verify current password
        const isValidPassword = await auth_2.AuthUtils.comparePassword(currentPassword, user.password);
        if (!isValidPassword) {
            return res.status(400).json({
                success: false,
                error: 'Current password is incorrect',
                timestamp: new Date()
            });
        }
        // Hash new password
        const hashedNewPassword = await auth_2.AuthUtils.hashPassword(newPassword);
        // Update password
        await prisma_1.default.user.update({
            where: { id: req.user.id },
            data: { password: hashedNewPassword }
        });
        // Revoke all refresh tokens to force re-login
        await prisma_1.default.refreshToken.updateMany({
            where: { userId: req.user.id },
            data: { isRevoked: true }
        });
        const response = {
            success: true,
            data: { message: 'Password changed successfully. Please log in again.' },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error changing password:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Get all users (admin only)
router.get('/all', auth_1.authenticateToken, auth_1.requireAdmin, async (req, res) => {
    try {
        const users = await prisma_1.default.user.findMany({
            select: {
                id: true,
                email: true,
                username: true,
                firstName: true,
                lastName: true,
                role: true,
                isActive: true,
                emailVerified: true,
                lastLoginAt: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: { createdAt: 'desc' }
        });
        const response = {
            success: true,
            data: { users },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error getting users:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Legacy endpoint for backward compatibility - creates a default user if needed
router.get('/default', async (req, res) => {
    try {
        const user = await prisma_1.default.user.upsert({
            where: { email: 'default@crypto-dashboard.com' },
            update: {},
            create: {
                email: 'default@crypto-dashboard.com',
                username: 'default',
                password: await auth_2.AuthUtils.hashPassword('defaultpassword123'),
                firstName: 'Default',
                lastName: 'User'
            }
        });
        const response = {
            success: true,
            data: { user_id: user.id },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error getting default user:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map