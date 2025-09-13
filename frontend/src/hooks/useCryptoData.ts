import { useState, useCallback, useRef } from 'react';
import { cryptoAPI, analyticsAPI } from '../services/api';
import type { CryptoCurrency } from '../types';
import type { DashboardState, LoadingState, ErrorState } from '../types/dashboard';
import { APP_CONFIG, UI_TEXT } from '../constants/app';
import { createDebugLogger } from '../utils/debug';

const debug = createDebugLogger('useCryptoData');

export const useCryptoData = () => {
  const [data, setData] = useState<DashboardState>({
    cryptos: [],
    analytics: null,
    priceHistory: [],
    selectedCrypto: null,
    watchlistItems: [],
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
  });

  const [loading, setLoading] = useState<LoadingState>({
    cryptos: true,
    analytics: true,
    chart: false,
  });

  const [error, setError] = useState<ErrorState>({
    message: null,
    type: 'warning',
  });

  const isInitialLoad = useRef(true);
  const currentPageRef = useRef(data.currentPage);

  // Update ref when currentPage changes
  currentPageRef.current = data.currentPage;

  const clearError = useCallback(() => {
    setError({ message: null });
  }, []);

  const loadCryptos = useCallback(async (page = 1) => {
    debug.log(`Loading cryptos for page: ${page}`);
    
    try {
      setError({ message: null });
      setLoading(prev => ({ ...prev, cryptos: true }));
      
      const response = await cryptoAPI.getLatest(page, APP_CONFIG.ITEMS_PER_PAGE);
      debug.log('API response received', { 
        success: response.success, 
        dataLength: response.data?.cryptos?.length 
      });
      
      if (response.success && response.data) {
        if (response.data.cryptos.length > 0) {
          setData(prev => ({
            ...prev,
            cryptos: response.data!.cryptos,
            totalPages: response.data!.pagination.totalPages,
            totalCount: response.data!.pagination.total,
            currentPage: page,
            selectedCrypto: !prev.selectedCrypto && response.data!.cryptos.length > 0 
              ? response.data!.cryptos[0] 
              : prev.selectedCrypto,
          }));
          debug.log('Cryptos data updated successfully');
        } else {
          // Handle empty response (might be during initial scraping)
          debug.warn('No crypto data received - might be during initial scraping');
          const message = response.data.message || 'No cryptocurrency data available yet. Please wait a moment while we load the data.';
          setError({ message, type: 'info' });
          
          // Auto-retry after 3 seconds if this is the initial load and we got an empty response
          if (isInitialLoad.current && page === 1) {
            debug.log('Scheduling auto-retry for initial load...');
            setTimeout(() => {
              debug.log('Auto-retrying initial load...');
              loadCryptos(1);
            }, 3000);
          }
        }
      } else {
        debug.warn('Invalid API response received');
        setError({ message: UI_TEXT.ERRORS.LOAD_CRYPTOS, type: 'warning' });
      }
    } catch (err) {
      debug.error('Error loading cryptos:', err);
      setError({ message: UI_TEXT.ERRORS.LOAD_CRYPTOS, type: 'critical' });
    } finally {
      setLoading(prev => ({ ...prev, cryptos: false }));
    }
  }, []); // Remove dependencies to prevent recreation

  const loadAnalytics = useCallback(async () => {
    debug.log('Loading analytics');
    
    try {
      setError({ message: null });
      const response = await analyticsAPI.getAnalytics();
      
      if (response.success && response.data) {
        setData(prev => ({ ...prev, analytics: response.data! }));
        debug.log('Analytics loaded successfully');
      } else {
        setError({ message: UI_TEXT.ERRORS.LOAD_ANALYTICS, type: 'warning' });
      }
    } catch (err) {
      debug.error('Error loading analytics:', err);
      setError({ message: UI_TEXT.ERRORS.LOAD_ANALYTICS, type: 'warning' });
    } finally {
      setLoading(prev => ({ ...prev, analytics: false }));
    }
  }, []);

  const loadPriceHistory = useCallback(async (cryptoId: string) => {
    if (!cryptoId) return;
    
    debug.log(`Loading price history for ${cryptoId}`);
    setLoading(prev => ({ ...prev, chart: true }));
    
    try {
      setError({ message: null });
      const response = await cryptoAPI.getHistory(
        cryptoId, 
        undefined, 
        undefined, 
        1, 
        APP_CONFIG.CHART_DATA_POINTS
      );
      
      if (response.success && response.data) {
        // Only update if the data is for the currently selected crypto
        setData(prev => {
          if (prev.selectedCrypto?.id === cryptoId) {
            return { ...prev, priceHistory: response.data!.history };
          }
          return prev; // Don't update if crypto selection changed
        });
        debug.log('Price history loaded', response.data.history.length);
      } else {
        setData(prev => {
          if (prev.selectedCrypto?.id === cryptoId) {
            return { ...prev, priceHistory: [] };
          }
          return prev;
        });
        setError({ message: UI_TEXT.ERRORS.LOAD_PRICE_HISTORY, type: 'warning' });
      }
    } catch (err) {
      debug.error('Error loading price history:', err);
      setData(prev => {
        if (prev.selectedCrypto?.id === cryptoId) {
          return { ...prev, priceHistory: [] };
        }
        return prev;
      });
      setError({ message: UI_TEXT.ERRORS.LOAD_PRICE_HISTORY, type: 'warning' });
    } finally {
      setLoading(prev => ({ ...prev, chart: false }));
    }
  }, []);

  const setSelectedCrypto = useCallback((crypto: CryptoCurrency | null) => {
    setData(prev => ({ ...prev, selectedCrypto: crypto }));
    if (crypto) {
      debug.log('Selected crypto changed', crypto.symbol);
    }
  }, []);

  const updateCryptosFromWebSocket = useCallback(() => {
    // Only reload if we have existing data to prevent blank pages
    const hasData = currentPageRef.current > 0;
    if (hasData) {
      debug.log('Triggering crypto reload from WebSocket');
      // Use a timeout to debounce rapid WebSocket updates and avoid dependency issues
      setTimeout(async () => {
        try {
          debug.log(`WebSocket updating cryptos for page: ${currentPageRef.current}`);
          setLoading(prev => ({ ...prev, cryptos: true }));
          
          const response = await cryptoAPI.getLatest(currentPageRef.current, APP_CONFIG.ITEMS_PER_PAGE);
          
          if (response.success && response.data && response.data.cryptos.length > 0) {
            setData(prev => ({
              ...prev,
              cryptos: response.data!.cryptos,
              totalPages: response.data!.pagination.totalPages,
              totalCount: response.data!.pagination.total,
            }));
          }
        } catch (err) {
          debug.error('Error updating cryptos from WebSocket:', err);
        } finally {
          setLoading(prev => ({ ...prev, cryptos: false }));
        }
      }, 500); // Increased timeout to prevent rapid calls
    }
  }, []); // No dependencies to prevent recreation

  return {
    data,
    loading,
    error,
    actions: {
      loadCryptos,
      loadAnalytics,
      loadPriceHistory,
      setSelectedCrypto,
      updateCryptosFromWebSocket,
      clearError,
    },
    refs: {
      isInitialLoad,
      currentPageRef,
    },
  };
}; 