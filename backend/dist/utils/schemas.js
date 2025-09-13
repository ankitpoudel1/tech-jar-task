"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePagination = exports.validateWatchlistRequest = exports.validateAlertRequest = exports.validateUserRegistration = exports.paginationSchema = exports.watchlistRequestSchema = exports.alertRequestSchema = exports.userRegistrationSchema = void 0;
const joi_1 = __importDefault(require("joi"));
// User schemas with type extraction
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
// Request validation schemas
exports.alertRequestSchema = joi_1.default.object({
    crypto_id: joi_1.default.string().uuid().required(),
    condition_type: joi_1.default.string().valid('price_above', 'price_below', 'change_above', 'change_below').required(),
    threshold_value: joi_1.default.number().required().min(0)
});
exports.watchlistRequestSchema = joi_1.default.object({
    crypto_id: joi_1.default.string().uuid().required()
});
exports.paginationSchema = joi_1.default.object({
    page: joi_1.default.number().integer().min(1).default(1),
    limit: joi_1.default.number().integer().min(1).max(200).default(200)
});
// ========================================
// VALIDATION HELPERS
// ========================================
const validateUserRegistration = (data) => exports.userRegistrationSchema.validate(data);
exports.validateUserRegistration = validateUserRegistration;
const validateAlertRequest = (data) => exports.alertRequestSchema.validate(data);
exports.validateAlertRequest = validateAlertRequest;
const validateWatchlistRequest = (data) => exports.watchlistRequestSchema.validate(data);
exports.validateWatchlistRequest = validateWatchlistRequest;
const validatePagination = (data) => exports.paginationSchema.validate(data);
exports.validatePagination = validatePagination;
//# sourceMappingURL=schemas.js.map