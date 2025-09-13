import Joi from 'joi';
export declare const userRegistrationSchema: Joi.ObjectSchema<any>;
export type UserRegistrationData = {
    email: string;
    username: string;
    password: string;
    firstName?: string;
    lastName?: string;
};
export declare const alertRequestSchema: Joi.ObjectSchema<any>;
export type AlertRequest = {
    crypto_id: string;
    condition_type: 'price_above' | 'price_below' | 'change_above' | 'change_below';
    threshold_value: number;
};
export declare const watchlistRequestSchema: Joi.ObjectSchema<any>;
export type WatchlistRequest = {
    crypto_id: string;
};
export declare const paginationSchema: Joi.ObjectSchema<any>;
export type PaginationParams = {
    page: number;
    limit: number;
};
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
export declare const validateUserRegistration: (data: unknown) => Joi.ValidationResult<any>;
export declare const validateAlertRequest: (data: unknown) => Joi.ValidationResult<any>;
export declare const validateWatchlistRequest: (data: unknown) => Joi.ValidationResult<any>;
export declare const validatePagination: (data: unknown) => Joi.ValidationResult<any>;
//# sourceMappingURL=schemas.d.ts.map