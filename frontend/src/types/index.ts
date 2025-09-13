export interface CryptoCurrency {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change_24h: number;
  market_cap: number;
  volume_24h: number;
  rank: number;
  scraped_at: string;
}

export interface CryptoSnapshot {
  id: string;
  crypto_id: string;
  price: number;
  change_24h: number;
  market_cap: number;
  volume_24h: number;
  rank: number;
  scraped_at: string;
}

export interface Watchlist {
  id: string;
  user_id: string;
  crypto_id: string;
  added_at: string;
  name?: string;
  symbol?: string;
  price?: number;
  change_24h?: number;
  market_cap?: number;
  volume_24h?: number;
  rank?: number;
}

export interface Alert {
  id: string;
  user_id: string;
  crypto_id: string;
  condition_type: 'price_above' | 'price_below' | 'change_above' | 'change_below';
  threshold_value: number;
  is_active: boolean;
  created_at: string;
  triggered_at?: string;
  crypto_name?: string;
  crypto_symbol?: string;
  current_price?: number;
  current_change?: number;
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
  type: 'snapshot_update' | 'alert_triggered' | 'watchlist_update' | 'connection' | 'error';
  data: any;
  timestamp: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
} 