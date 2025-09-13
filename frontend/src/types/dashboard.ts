import type { CryptoCurrency, Analytics, CryptoSnapshot } from './index';

export interface DashboardState {
  cryptos: CryptoCurrency[];
  analytics: Analytics | null;
  priceHistory: CryptoSnapshot[];
  selectedCrypto: CryptoCurrency | null;
  watchlistItems: string[];
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

export interface LoadingState {
  cryptos: boolean;
  analytics: boolean;
  chart: boolean;
}

export interface ErrorState {
  message: string | null;
  type?: 'critical' | 'warning' | 'info';
}

export interface NotificationData {
  id: string;
  message: string;
  crypto: {
    name: string;
    symbol: string;
  };
  condition_type: string;
  threshold_value: number;
  current_value: number;
  timestamp: string;
  read: boolean;
}

export interface BannerNotification {
  type: string;
  data: {
    crypto_name?: string;
    crypto_symbol?: string;
    message?: string;
    current_price?: number;
    current_change?: number;
    condition_type?: string;
    threshold_value?: number;
  };
  timestamp: string;
}

export interface PaginationControls {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  canGoNext: boolean;
  canGoPrevious: boolean;
}

export interface DashboardActions {
  loadCryptos: (page?: number) => Promise<void>;
  loadAnalytics: () => Promise<void>;
  loadPriceHistory: (cryptoId: string) => Promise<void>;
  loadWatchlist: () => Promise<void>;
  addToWatchlist: (crypto: CryptoCurrency) => Promise<void>;
  setSelectedCrypto: (crypto: CryptoCurrency | null) => void;
  dismissNotification: (index: number) => void;
  markAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  removeNotification: (id: string) => void;
} 