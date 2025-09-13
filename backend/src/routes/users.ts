import { Router } from 'express';
import prisma from '../database/prisma';
import { ApiResponse } from '../types';
import { AuthenticatedRequest, authenticateToken, requireAdmin } from '../middleware/auth';
import { validateUpdateUserProfile, validateChangePassword } from '../utils/validation';
import { AuthUtils } from '../utils/auth';

const router = Router();

// Get current user profile (protected)
router.get('/profile', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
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

    const response: ApiResponse<any> = {
      success: true,
      data: { user },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Error getting user profile:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Update user profile (protected)
router.patch('/profile', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { error, value } = validateUpdateUserProfile(req.body);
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
      const existingUser = await prisma.user.findFirst({
        where: {
          username,
          id: { not: req.user!.id }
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

    const updatedUser = await prisma.user.update({
      where: { id: req.user!.id },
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

    const response: ApiResponse<any> = {
      success: true,
      data: { user: updatedUser },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Error updating user profile:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Change password (protected)
router.patch('/change-password', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { error, value } = validateChangePassword(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
        timestamp: new Date()
      });
    }

    const { currentPassword, newPassword } = value;

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        timestamp: new Date()
      });
    }

    // Verify current password
    const isValidPassword = await AuthUtils.comparePassword(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        error: 'Current password is incorrect',
        timestamp: new Date()
      });
    }

    // Hash new password
    const hashedNewPassword = await AuthUtils.hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { password: hashedNewPassword }
    });

    // Revoke all refresh tokens to force re-login
    await prisma.refreshToken.updateMany({
      where: { userId: req.user!.id },
      data: { isRevoked: true }
    });

    const response: ApiResponse<any> = {
      success: true,
      data: { message: 'Password changed successfully. Please log in again.' },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Get all users (admin only)
router.get('/all', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res) => {
  try {
    const users = await prisma.user.findMany({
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

    const response: ApiResponse<any> = {
      success: true,
      data: { users },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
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
    const user = await prisma.user.upsert({
      where: { email: 'default@crypto-dashboard.com' },
      update: {},
      create: { 
        email: 'default@crypto-dashboard.com',
        username: 'default',
        password: await AuthUtils.hashPassword('defaultpassword123'),
        firstName: 'Default',
        lastName: 'User'
      }
    });

    const response: ApiResponse<any> = {
      success: true,
      data: { user_id: user.id },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Error getting default user:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

export default router; 