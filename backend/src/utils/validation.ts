import Joi from 'joi';

export const cryptoSchema = Joi.object({
  name: Joi.string().required().min(1).max(255),
  symbol: Joi.string().required().min(1).max(20).uppercase(),
  price: Joi.number().required().min(0),
  change_24h: Joi.number().required(),
  market_cap: Joi.number().required().min(0),
  volume_24h: Joi.number().required().min(0),
  rank: Joi.number().integer().required().min(1)
});

export const userSchema = Joi.object({
  username: Joi.string().required().min(3).max(50).alphanum()
});

export const watchlistSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  crypto_id: Joi.string().uuid().required()
});

export const alertSchema = Joi.object({
  user_id: Joi.string().uuid().required(),
  crypto_id: Joi.string().uuid().required(),
  condition_type: Joi.string().valid('price_above', 'price_below', 'change_above', 'change_below').required(),
  threshold_value: Joi.number().required()
});

export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(200)
});

export const dateRangeSchema = Joi.object({
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date'))
});

export const cryptoHistorySchema = Joi.object({
  start_date: Joi.date().iso(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(200)
});

export const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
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

export const validateQuery = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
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

export const validateParams = (schema: Joi.ObjectSchema) => {
  return (req: any, res: any, next: any) => {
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

export const cryptoParamsSchema = Joi.object({
  crypto_id: Joi.string().uuid().required()
}); 

// Authentication validation schemas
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

export const userLoginSchema = Joi.object({
  identifier: Joi.string().required().min(3).max(255), // email or username
  password: Joi.string().required().min(1).max(255)
});

export const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required()
});

export const updateUserProfileSchema = Joi.object({
  firstName: Joi.string().optional().max(100).allow(''),
  lastName: Joi.string().optional().max(100).allow(''),
  username: Joi.string().optional().min(3).max(50).alphanum()
});

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().required().min(8).max(255)
    .pattern(new RegExp('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'))
    .messages({
      'string.pattern.base': 'Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'
    })
});

// External API validation schemas
export const liveCoinWatchApiResponseSchema = Joi.object({
  success: Joi.boolean().required(),
  data: Joi.array().items(Joi.object({
    name: Joi.string().required(),
    code: Joi.string().required(),
    price: Joi.number().min(0).required(),
    rank: Joi.number().integer().min(1).max(1000).required(),
    cap: Joi.number().min(0).default(0),
    volume: Joi.number().min(0).default(0),
    delta: Joi.object({
      day: Joi.number().default(1)
    }).unknown().default({})  // Allow additional fields like 'hour', 'week', etc.
  }).unknown()).required(),  // Allow additional fields in coin objects
  total: Joi.number().integer().min(0).optional()
}).unknown();  // Allow additional fields in main response

export const scrapedCryptoDataSchema = Joi.object({
  name: Joi.string().required().min(1).max(255),
  symbol: Joi.string().required().min(1).max(20),
  price: Joi.number().required().min(0),
  change_24h: Joi.number().required(),
  market_cap: Joi.number().required().min(0),
  volume_24h: Joi.number().required().min(0),
  rank: Joi.number().integer().required().min(1).max(1000)
});

// Core domain schemas for consistent validation
export const cryptoCurrencyCreateSchema = Joi.object({
  name: Joi.string().required().min(1).max(255),
  symbol: Joi.string().required().min(1).max(20).uppercase()
});

export const cryptoSnapshotCreateSchema = Joi.object({
  cryptoId: Joi.string().uuid().required(),
  price: Joi.number().required().min(0),
  change24h: Joi.number().required(),
  marketCap: Joi.string().required(), // BigInt as string
  volume24h: Joi.string().required(), // BigInt as string
  rank: Joi.number().integer().required().min(1),
  scrapedAt: Joi.date().required()
});

// These schemas moved to ../utils/schemas.ts for schema-first approach
// Keeping backward compatibility exports
export { 
  alertRequestSchema as alertCreateRequestSchema,
  watchlistRequestSchema as watchlistAddRequestSchema, 
  paginationSchema as paginationRequestSchema
} from './schemas';

// Validation helper functions
// User validation helpers
export const validateUserRegistration = (data: any) => userRegistrationSchema.validate(data);
export const validateUserLogin = (data: any) => userLoginSchema.validate(data);
export const validateRefreshToken = (data: any) => refreshTokenSchema.validate(data);
export const validateUpdateUserProfile = (data: any) => updateUserProfileSchema.validate(data);
export const validateChangePassword = (data: any) => changePasswordSchema.validate(data);

// External API validation helpers
export const validateLiveCoinWatchResponse = (data: any) => liveCoinWatchApiResponseSchema.validate(data);
export const validateScrapedCryptoData = (data: any) => scrapedCryptoDataSchema.validate(data);

// Domain validation helpers - using schema-first approach
export const validateCryptoCurrencyCreate = (data: any) => cryptoCurrencyCreateSchema.validate(data);
export const validateCryptoSnapshotCreate = (data: any) => cryptoSnapshotCreateSchema.validate(data);

// Import validation helpers from schema-first file
export { 
  validateAlertRequest as validateAlertCreateRequest,
  validateWatchlistRequest as validateWatchlistAddRequest,
  validatePagination as validatePaginationRequest 
} from './schemas'; 