"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthUtils = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
class AuthUtils {
    static async hashPassword(password) {
        const saltRounds = 12;
        return await bcryptjs_1.default.hash(password, saltRounds);
    }
    static async comparePassword(password, hashedPassword) {
        return await bcryptjs_1.default.compare(password, hashedPassword);
    }
    static generateAccessToken(payload) {
        return jsonwebtoken_1.default.sign(payload, JWT_SECRET, {
            expiresIn: JWT_EXPIRES_IN,
            issuer: 'crypto-dashboard',
            audience: 'crypto-dashboard-users'
        });
    }
    static generateRefreshToken(payload) {
        return jsonwebtoken_1.default.sign(payload, JWT_REFRESH_SECRET, {
            expiresIn: JWT_REFRESH_EXPIRES_IN,
            issuer: 'crypto-dashboard',
            audience: 'crypto-dashboard-users'
        });
    }
    static verifyAccessToken(token) {
        try {
            return jsonwebtoken_1.default.verify(token, JWT_SECRET, {
                issuer: 'crypto-dashboard',
                audience: 'crypto-dashboard-users'
            });
        }
        catch (error) {
            throw new Error('Invalid or expired access token');
        }
    }
    static verifyRefreshToken(token) {
        try {
            return jsonwebtoken_1.default.verify(token, JWT_REFRESH_SECRET, {
                issuer: 'crypto-dashboard',
                audience: 'crypto-dashboard-users'
            });
        }
        catch (error) {
            throw new Error('Invalid or expired refresh token');
        }
    }
    static extractTokenFromHeader(authHeader) {
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return null;
        }
        return authHeader.substring(7);
    }
    static generateTokens(user) {
        const payload = {
            userId: user.id,
            email: user.email,
            role: user.role
        };
        return {
            accessToken: this.generateAccessToken(payload),
            refreshToken: this.generateRefreshToken(payload)
        };
    }
    static getRefreshTokenExpiry() {
        const expiryMs = JWT_REFRESH_EXPIRES_IN.includes('d')
            ? parseInt(JWT_REFRESH_EXPIRES_IN) * 24 * 60 * 60 * 1000
            : parseInt(JWT_REFRESH_EXPIRES_IN) * 60 * 60 * 1000;
        return new Date(Date.now() + expiryMs);
    }
}
exports.AuthUtils = AuthUtils;
//# sourceMappingURL=auth.js.map