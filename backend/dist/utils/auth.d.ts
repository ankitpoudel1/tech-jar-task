import { User } from '../types';
export interface JwtPayload {
    userId: string;
    email: string;
    role: string;
}
export declare class AuthUtils {
    static hashPassword(password: string): Promise<string>;
    static comparePassword(password: string, hashedPassword: string): Promise<boolean>;
    static generateAccessToken(payload: JwtPayload): string;
    static generateRefreshToken(payload: JwtPayload): string;
    static verifyAccessToken(token: string): JwtPayload;
    static verifyRefreshToken(token: string): JwtPayload;
    static extractTokenFromHeader(authHeader: string | undefined): string | null;
    static generateTokens(user: User): {
        accessToken: string;
        refreshToken: string;
    };
    static getRefreshTokenExpiry(): Date;
}
//# sourceMappingURL=auth.d.ts.map