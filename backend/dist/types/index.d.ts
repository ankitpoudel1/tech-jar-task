export type { UserRegistrationData, AlertRequest, WatchlistRequest, PaginationParams, AlertWithCrypto, WatchlistWithCrypto, CryptoSnapshotWithCrypto } from '../utils/schemas';
export interface CryptoCurrency {
    id: string;
    name: string;
    symbol: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface CryptoSnapshot {
    id: string;
    cryptoId: string;
    price: number;
    change24h: number;
    marketCap: bigint;
    volume24h: bigint;
    rank: number;
    scrapedAt: Date;
    createdAt: Date;
}
export interface User {
    id: string;
    email: string;
    username: string;
    password: string;
    firstName?: string | null;
    lastName?: string | null;
    role: 'USER' | 'ADMIN' | 'PREMIUM';
    isActive: boolean;
    emailVerified: boolean;
    lastLoginAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}
export interface Watchlist {
    id: string;
    userId: string;
    cryptoId: string;
    addedAt: Date;
}
export interface Alert {
    id: string;
    userId: string;
    cryptoId: string;
    conditionType: string;
    thresholdValue: number;
    isActive: boolean;
    createdAt: Date;
    triggeredAt?: Date;
}
export interface CryptoCurrencyWithSnapshots extends CryptoCurrency {
    snapshots: CryptoSnapshot[];
}
export interface Analytics {
    average_24h_change: number;
    highest_volume_coin: {
        symbol: string;
        volume: number;
    };
    market_dominance: Array<{
        symbol: string;
        dominance_percentage: number;
    }>;
    momentum_coins: {
        gainers: string[];
        losers: string[];
    };
    volatility_data: Array<{
        symbol: string;
        volatility_score: number;
    }>;
}
export interface WebSocketMessage {
    type: 'snapshot_update' | 'alert_triggered' | 'watchlist_update';
    data: any;
    timestamp: Date;
}
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    timestamp: Date;
}
export interface PaginationInfo {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}
export interface CryptoListResponse {
    cryptos: {
        id: string;
        name: string;
        symbol: string;
        price: number;
        change_24h: number;
        market_cap: number;
        volume_24h: number;
        rank: number;
        scraped_at: Date;
    }[];
    pagination: PaginationInfo;
    message?: string;
}
export interface CryptoSearchResponse {
    id: string;
    name: string;
    symbol: string;
    price: number | null;
    change_24h: number | null;
    market_cap: number | null;
    volume_24h: number | null;
    rank: number | null;
    scraped_at: Date | null;
}
export interface CryptoHistoryResponse {
    history: {
        id: string;
        price: number;
        change_24h: number;
        market_cap: number;
        volume_24h: number;
        rank: number;
        scraped_at: Date;
        name: string;
        symbol: string;
    }[];
    pagination: PaginationInfo;
}
export interface UserProfileResponse {
    user: {
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        role: string;
        isActive: boolean;
        emailVerified: boolean;
        lastLoginAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    };
}
export interface AuthResponse {
    user: {
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        role: string;
        createdAt: Date;
    };
    accessToken: string;
    refreshToken: string;
}
export interface RefreshTokenResponse {
    accessToken: string;
    refreshToken: string;
}
export interface WatchlistItemResponse {
    id: string;
    added_at: Date;
    crypto_id: string;
    name: string;
    symbol: string;
    price: number | null;
    change_24h: number | null;
    market_cap: number | null;
    volume_24h: number | null;
    rank: number | null;
    scraped_at: Date | null;
}
export interface AlertResponse {
    id: string;
    condition_type: string;
    threshold_value: number;
    is_active: boolean;
    created_at: Date;
    triggered_at: Date | null;
    crypto_id: string;
    crypto_name: string;
    crypto_symbol: string;
    current_price: number | null;
    current_change: number | null;
}
export interface AlertCreateResponse {
    id: string;
    user_id: string;
    crypto_id: string;
    condition_type: string;
    threshold_value: number;
    is_active: boolean;
    created_at: Date;
}
export interface AlertToggleResponse {
    id: string;
    is_active: boolean;
    message: string;
}
export interface SuccessResponse {
    message: string;
}
export interface EnrichedAlert {
    id: string;
    userId: string;
    conditionType: string;
    thresholdValue: number;
    isActive: boolean;
    createdAt: Date;
    triggeredAt: Date | null;
    symbol: string;
    name: string;
    current_price: number;
    current_change: number;
}
export interface ScrapedCryptoData {
    name: string;
    symbol: string;
    price: number;
    change_24h: number;
    market_cap: number;
    volume_24h: number;
    rank: number;
}
export interface LiveCoinWatchCoin {
    name: string;
    code: string;
    price: number;
    rank: number;
    cap: number;
    volume: number;
    delta: {
        day: number;
    };
}
export interface WatchlistAddResponse {
    id: string;
    user_id: string;
    crypto_id: string;
    added_at: Date;
}
//# sourceMappingURL=index.d.ts.map