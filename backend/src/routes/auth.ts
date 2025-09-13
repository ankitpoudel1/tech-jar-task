import { Router } from 'express';
import { AuthUtils } from '../utils/auth';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth';
import prisma from '../database/prisma';
import { ApiResponse, AuthResponse, UserProfileResponse, RefreshTokenResponse } from '../types';
import { validateUserRegistration, type UserRegistrationData } from '../utils/schemas';
import { validateUserLogin, validateRefreshToken } from '../utils/validation';

const router = Router();

// Rate limiting disabled for development

// Register new user
router.post('/register', async (req, res) => {
  try {
    const { error, value } = validateUserRegistration(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
        timestamp: new Date()
      });
    }

    const { email, username, password, firstName, lastName } = value;

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username }
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'User with this email or username already exists',
        timestamp: new Date()
      });
    }

    // Hash password
    const hashedPassword = await AuthUtils.hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        password: hashedPassword,
        firstName,
        lastName
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        createdAt: true
      }
    });

    // Generate tokens
    const { accessToken, refreshToken } = AuthUtils.generateTokens({
      ...user,
      password: hashedPassword,
      isActive: true,
      emailVerified: false,
      lastLoginAt: null,
      updatedAt: new Date()
    });

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: AuthUtils.getRefreshTokenExpiry()
      }
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        user,
        accessToken,
        refreshToken
      },
      timestamp: new Date()
    };

    res.status(201).json(response);
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { error, value } = validateUserLogin(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
        timestamp: new Date()
      });
    }

    const { identifier, password } = value;

    // Find user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier }
        ],
        isActive: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        timestamp: new Date()
      });
    }

    // Verify password
    const isValidPassword = await AuthUtils.comparePassword(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials',
        timestamp: new Date()
      });
    }

    // Generate tokens
    const { accessToken, refreshToken } = AuthUtils.generateTokens(user);

    // Store refresh token
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: AuthUtils.getRefreshTokenExpiry()
      }
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          createdAt: user.createdAt
        },
        accessToken,
        refreshToken
      },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Refresh access token
router.post('/refresh', async (req, res) => {
  try {
    const { error, value } = validateRefreshToken(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
        timestamp: new Date()
      });
    }

    const { refreshToken } = value;

    // Verify refresh token
    let payload;
    try {
      payload = AuthUtils.verifyRefreshToken(refreshToken);
    } catch (err) {
      return res.status(401).json({
        success: false,
        error: 'Invalid refresh token',
        timestamp: new Date()
      });
    }

    // Check if refresh token exists and is not revoked
    const storedToken = await prisma.refreshToken.findFirst({
      where: {
        token: refreshToken,
        userId: payload.userId,
        isRevoked: false,
        expiresAt: {
          gt: new Date()
        }
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true
          }
        }
      }
    });

    if (!storedToken || !storedToken.user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
        timestamp: new Date()
      });
    }

    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = AuthUtils.generateTokens({
      ...storedToken.user,
      password: '',
      emailVerified: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // Revoke old refresh token and create new one
    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { isRevoked: true }
      }),
      prisma.refreshToken.create({
        data: {
          token: newRefreshToken,
          userId: storedToken.user.id,
          expiresAt: AuthUtils.getRefreshTokenExpiry()
        }
      })
    ]);

    const response: ApiResponse<RefreshTokenResponse> = {
      success: true,
      data: {
        accessToken,
        refreshToken: newRefreshToken
      },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Logout user
router.post('/logout', authenticateToken, async (req: AuthenticatedRequest, res) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      // Revoke the refresh token
      await prisma.refreshToken.updateMany({
        where: {
          token: refreshToken,
          userId: req.user!.id
        },
        data: {
          isRevoked: true
        }
      });
    }

    const response: ApiResponse<any> = {
      success: true,
      data: { message: 'Logged out successfully' },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

// Get current user profile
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

    const response: ApiResponse<UserProfileResponse> = {
      success: true,
      data: { user },
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

export default router; 