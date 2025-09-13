export const APP_CONFIG = {
  WEBSOCKET_URL: import.meta.env.VITE_WS_URL || 'ws://localhost:3002',
  REFRESH_INTERVAL: 5 * 60 * 1000, // 5 minutes
  HEARTBEAT_INTERVAL: 30000, // 30 seconds
  ITEMS_PER_PAGE: 50,
  MAX_RENDER_COUNT: 10,
  MAX_VISIBLE_PAGES: 5,
  MAX_NOTIFICATION_HISTORY: 10,
  MAX_BANNER_NOTIFICATIONS: 3,
  CHART_DATA_POINTS: 200,
} as const;

export const UI_TEXT = {
  APP_NAME: 'Crypto Dashboard',
  APP_NAME_SHORT: 'Crypto',
  ERRORS: {
    WEBSOCKET_CONNECTION: 'WebSocket connection failed - using cached data',
    LOAD_CRYPTOS: 'Failed to load cryptocurrency data',
    LOAD_ANALYTICS: 'Failed to load analytics',
    LOAD_PRICE_HISTORY: 'Failed to load price history',
    LOAD_WATCHLIST: 'Failed to load watchlist',
    UPDATE_WATCHLIST: 'Failed to update watchlist',
    GENERIC: 'Something went wrong',
  },
  LOADING: {
    SELECT_CRYPTO: 'Click on any cryptocurrency in the table to view its price chart',
  },
  NOTIFICATIONS: {
    REAL_TIME_UNAVAILABLE: 'Real-time updates unavailable. Using cached data.',
    ALERT_TRIGGERED: 'alert triggered',
    NEW_ALERT: 'New alert triggered',
  },
} as const;

export const PAGINATION_CONFIG = {
  DEFAULT_PAGE: 1,
  MAX_VISIBLE_PAGES: 5,
} as const;

export const DEBUG_CONFIG = {
  ENABLED: process.env.NODE_ENV === 'development',
  PREFIX: '[DASHBOARD DEBUG]',
} as const; 