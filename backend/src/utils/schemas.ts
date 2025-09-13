import Joi from 'joi';

// User schemas with type extraction
export const userRegistrationSchema = Joi.object({
  email: Joi.string().email().required().max(255),
  username: Joi.string().required().min(3).max(50).alphanum(),
  password: Joi.string().required().min(8).max(255)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
  firstName: Joi.string().optional().max(100).allow(''),
  lastName: Joi.string().optional().max(100).allow('')
});

// Extract TypeScript type from Joi schema
export type UserRegistrationData = {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
};

// Request validation schemas
export const alertRequestSchema = Joi.object({
  crypto_id: Joi.string().uuid().required(),
  condition_type: Joi.string().valid('price_above', 'price_below', 'change_above', 'change_below').required(),
  threshold_value: Joi.number().required().min(0)
});

export type AlertRequest = {
  crypto_id: string;
  condition_type: 'price_above' | 'price_below' | 'change_above' | 'change_below';
  threshold_value: number;
};

export const watchlistRequestSchema = Joi.object({
  crypto_id: Joi.string().uuid().required()
});

export type WatchlistRequest = {
  crypto_id: string;
};

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(200)
});

export type PaginationParams = {
  page: number;
  limit: number;
};

// Prisma query result types
export type AlertWithCrypto = {
  id: string;
  conditionType: string;
  thresholdValue: number;
  isActive: boolean;
  triggeredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  cryptoId: string;
  crypto: {
    id: string;
    name: string;
    symbol: string;
    snapshots: Array<{
      id: string;
      price: number;
      change24h: number;
      marketCap: bigint;
      volume24h: bigint;
      rank: number;
      scrapedAt: Date;
    }>;
  };
};

export type WatchlistWithCrypto = {
  id: string;
  userId: string;
  cryptoId: string;
  createdAt: Date;
  crypto: {
    id: string;
    name: string;
    symbol: string;
  };
};

export type CryptoSnapshotWithCrypto = {
  id: string;
  price: number;
  change24h: number;
  marketCap: bigint;
  volume24h: bigint;
  rank: number;
  scrapedAt: Date;
  cryptoId: string;
  crypto: {
    id: string;
    name: string;
    symbol: string;
  };
};

// ========================================
// VALIDATION HELPERS
// ========================================

export const validateUserRegistration = (data: unknown) => 
  userRegistrationSchema.validate(data);

export const validateAlertRequest = (data: unknown) => 
  alertRequestSchema.validate(data);

export const validateWatchlistRequest = (data: unknown) => 
  watchlistRequestSchema.validate(data);

export const validatePagination = (data: unknown) => 
  paginationSchema.validate(data);
