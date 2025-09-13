"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePaginationRequest = exports.validateWatchlistAddRequest = exports.validateAlertCreateRequest = exports.validateCryptoSnapshotCreate = exports.validateCryptoCurrencyCreate = exports.validateScrapedCryptoData = exports.validateLiveCoinWatchResponse = exports.validateChangePassword = exports.validateUpdateUserProfile = exports.validateRefreshToken = exports.validateUserLogin = exports.validateUserRegistration = exports.paginationRequestSchema = exports.watchlistAddRequestSchema = exports.alertCreateRequestSchema = exports.cryptoSnapshotCreateSchema = exports.cryptoCurrencyCreateSchema = exports.scrapedCryptoDataSchema = exports.liveCoinWatchApiResponseSchema = exports.changePasswordSchema = exports.updateUserProfileSchema = exports.refreshTokenSchema = exports.userLoginSchema = exports.userRegistrationSchema = exports.cryptoParamsSchema = exports.validateParams = exports.validateQuery = exports.validateRequest = exports.cryptoHistorySchema = exports.dateRangeSchema = exports.paginationSchema = exports.alertSchema = exports.watchlistSchema = exports.userSchema = exports.cryptoSchema = void 0;
const joi_1 = __importDefault(require("joi"));
exports.cryptoSchema = joi_1.default.object({
    name: joi_1.default.string().required().min(1).max(255),
    symbol: joi_1.default.string().required().min(1).max(20).uppercase(),
    price: joi_1.default.number().required().min(0),
    change_24h: joi_1.default.number().required(),
    market_cap: joi_1.default.number().required().min(0),
    volume_24h: joi_1.default.number().required().min(0),
    rank: joi_1.default.number().integer().required().min(1)
});
exports.userSchema = joi_1.default.object({
    username: joi_1.default.string().required().min(3).max(50).alphanum()
});
exports.watchlistSchema = joi_1.default.object({
    user_id: joi_1.default.string().uuid().required(),
    crypto_id: joi_1.default.string().uuid().required()
});
exports.alertSchema = joi_1.default.object({
    user_id: joi_1.default.string().uuid().required(),
    crypto_id: joi_1.default.string().uuid().required(),
    condition_type: joi_1.default.string().valid('price_above', 'price_below', 'change_above', 'change_below').required(),
    threshold_value: joi_1.default.number().required()
});
exports.paginationSchema = joi_1.default.object({
    page: joi_1.default.number().integer().min(1).default(1),
    limit: joi_1.default.number().integer().min(1).max(200).default(200)
});
exports.dateRangeSchema = joi_1.default.object({
    start_date: joi_1.default.date().iso(),
    end_date: joi_1.default.date().iso().min(joi_1.default.ref('start_date'))
});
exports.cryptoHistorySchema = joi_1.default.object({
    start_date: joi_1.default.date().iso(),
    end_date: joi_1.default.date().iso().min(joi_1.default.ref('start_date')),
    page: joi_1.default.number().integer().min(1).default(1),
    limit: joi_1.default.number().integer().min(1).max(200).default(200)
});
const validateRequest = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        next();
    };
};
exports.validateRequest = validateRequest;
const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        req.query = value;
        next();
    };
};
exports.validateQuery = validateQuery;
const validateParams = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.params);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        req.params = value;
        next();
    };
};
exports.validateParams = validateParams;
exports.cryptoParamsSchema = joi_1.default.object({
    crypto_id: joi_1.default.string().uuid().required()
});
// Authentication validation schemas
exports.userRegistrationSchema = joi_1.default.object({
    email: joi_1.default.string().email().required().max(255),
    username: joi_1.default.string().required().min(3).max(50).alphanum(),
    password: joi_1.default.string().required().min(8).max(255)
        .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
        .messages({
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    }),
    firstName: joi_1.default.string().optional().max(100).allow(''),
    lastName: joi_1.default.string().optional().max(100).allow('')
});
exports.userLoginSchema = joi_1.default.object({
    identifier: joi_1.default.string().required().min(3).max(255), // email or username
    password: joi_1.default.string().required().min(1).max(255)
});
exports.refreshTokenSchema = joi_1.default.object({
    refreshToken: joi_1.default.string().required()
});
exports.updateUserProfileSchema = joi_1.default.object({
    firstName: joi_1.default.string().optional().max(100).allow(''),
    lastName: joi_1.default.string().optional().max(100).allow(''),
    username: joi_1.default.string().optional().min(3).max(50).alphanum()
});
exports.changePasswordSchema = joi_1.default.object({
    currentPassword: joi_1.default.string().required(),
    newPassword: joi_1.default.string().required().min(8).max(255)
        .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
        .messages({
        'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    })
});
// External API validation schemas
exports.liveCoinWatchApiResponseSchema = joi_1.default.object({
    success: joi_1.default.boolean().required(),
    data: joi_1.default.array().items(joi_1.default.object({
        name: joi_1.default.string().required(),
        code: joi_1.default.string().required(),
        price: joi_1.default.number().min(0).required(),
        rank: joi_1.default.number().integer().min(1).max(1000).required(),
        cap: joi_1.default.number().min(0).default(0),
        volume: joi_1.default.number().min(0).default(0),
        delta: joi_1.default.object({
            day: joi_1.default.number().default(1)
        }).unknown().default({}) // Allow additional fields like 'hour', 'week', etc.
    }).unknown()).required(), // Allow additional fields in coin objects
    total: joi_1.default.number().integer().min(0).optional()
}).unknown(); // Allow additional fields in main response
exports.scrapedCryptoDataSchema = joi_1.default.object({
    name: joi_1.default.string().required().min(1).max(255),
    symbol: joi_1.default.string().required().min(1).max(20),
    price: joi_1.default.number().required().min(0),
    change_24h: joi_1.default.number().required(),
    market_cap: joi_1.default.number().required().min(0),
    volume_24h: joi_1.default.number().required().min(0),
    rank: joi_1.default.number().integer().required().min(1).max(1000)
});
// Core domain schemas for consistent validation
exports.cryptoCurrencyCreateSchema = joi_1.default.object({
    name: joi_1.default.string().required().min(1).max(255),
    symbol: joi_1.default.string().required().min(1).max(20).uppercase()
});
exports.cryptoSnapshotCreateSchema = joi_1.default.object({
    cryptoId: joi_1.default.string().uuid().required(),
    price: joi_1.default.number().required().min(0),
    change24h: joi_1.default.number().required(),
    marketCap: joi_1.default.string().required(), // BigInt as string
    volume24h: joi_1.default.string().required(), // BigInt as string
    rank: joi_1.default.number().integer().required().min(1),
    scrapedAt: joi_1.default.date().required()
});
// These schemas moved to ../utils/schemas.ts for schema-first approach
// Keeping backward compatibility exports
var schemas_1 = require("./schemas");
Object.defineProperty(exports, "alertCreateRequestSchema", { enumerable: true, get: function () { return schemas_1.alertRequestSchema; } });
Object.defineProperty(exports, "watchlistAddRequestSchema", { enumerable: true, get: function () { return schemas_1.watchlistRequestSchema; } });
Object.defineProperty(exports, "paginationRequestSchema", { enumerable: true, get: function () { return schemas_1.paginationSchema; } });
// Validation helper functions
// User validation helpers
const validateUserRegistration = (data) => exports.userRegistrationSchema.validate(data);
exports.validateUserRegistration = validateUserRegistration;
const validateUserLogin = (data) => exports.userLoginSchema.validate(data);
exports.validateUserLogin = validateUserLogin;
const validateRefreshToken = (data) => exports.refreshTokenSchema.validate(data);
exports.validateRefreshToken = validateRefreshToken;
const validateUpdateUserProfile = (data) => exports.updateUserProfileSchema.validate(data);
exports.validateUpdateUserProfile = validateUpdateUserProfile;
const validateChangePassword = (data) => exports.changePasswordSchema.validate(data);
exports.validateChangePassword = validateChangePassword;
// External API validation helpers
const validateLiveCoinWatchResponse = (data) => exports.liveCoinWatchApiResponseSchema.validate(data);
exports.validateLiveCoinWatchResponse = validateLiveCoinWatchResponse;
const validateScrapedCryptoData = (data) => exports.scrapedCryptoDataSchema.validate(data);
exports.validateScrapedCryptoData = validateScrapedCryptoData;
// Domain validation helpers - using schema-first approach
const validateCryptoCurrencyCreate = (data) => exports.cryptoCurrencyCreateSchema.validate(data);
exports.validateCryptoCurrencyCreate = validateCryptoCurrencyCreate;
const validateCryptoSnapshotCreate = (data) => exports.cryptoSnapshotCreateSchema.validate(data);
exports.validateCryptoSnapshotCreate = validateCryptoSnapshotCreate;
// Import validation helpers from schema-first file
var schemas_2 = require("./schemas");
Object.defineProperty(exports, "validateAlertCreateRequest", { enumerable: true, get: function () { return schemas_2.validateAlertRequest; } });
Object.defineProperty(exports, "validateWatchlistAddRequest", { enumerable: true, get: function () { return schemas_2.validateWatchlistRequest; } });
Object.defineProperty(exports, "validatePaginationRequest", { enumerable: true, get: function () { return schemas_2.validatePagination; } });
//# sourceMappingURL=validation.js.map