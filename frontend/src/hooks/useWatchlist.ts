import { useState, useCallback } from 'react';
import { watchlistAPI } from '../services/api';
import type { CryptoCurrency, Watchlist } from '../types';
import { UI_TEXT } from '../constants/app';
import { createDebugLogger } from '../utils/debug';

const debug = createDebugLogger('useWatchlist');

export const useWatchlist = () => {
  const [watchlistItems, setWatchlistItems] = useState<string[]>([]);
  const [watchlistData, setWatchlistData] = useState<Watchlist[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const loadWatchlist = useCallback(async () => {
    debug.log('Loading watchlist');
    
    try {
      setError(null);
      setLoading(true);
      const response = await watchlistAPI.getWatchlist();
      
      if (response.success && response.data) {
        const items = response.data.map(item => item.crypto_id);
        setWatchlistItems(items);
        setWatchlistData(response.data); // Store full watchlist data
        debug.log('Watchlist loaded', items.length);
      } else {
        setError(UI_TEXT.ERRORS.LOAD_WATCHLIST);
      }
    } catch (err) {
      debug.error('Error loading watchlist:', err);
      setError(UI_TEXT.ERRORS.LOAD_WATCHLIST);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleWatchlistItem = useCallback(async (crypto: CryptoCurrency) => {
    debug.log(`Toggling watchlist for ${crypto.symbol}`);
    
    try {
      setError(null);
      const isInWatchlist = watchlistItems.includes(crypto.id);
      
      if (isInWatchlist) {
        await watchlistAPI.removeFromWatchlist(crypto.id);
        setWatchlistItems(prev => prev.filter(id => id !== crypto.id));
        setWatchlistData(prev => prev.filter(item => item.crypto_id !== crypto.id));
        debug.log(`Removed ${crypto.symbol} from watchlist`);
      } else {
        await watchlistAPI.addToWatchlist(crypto.id);
        setWatchlistItems(prev => [...prev, crypto.id]);
        // For added items, we'll refresh the watchlist to get full data
        loadWatchlist();
        debug.log(`Added ${crypto.symbol} to watchlist`);
      }
    } catch (err) {
      debug.error('Error updating watchlist:', err);
      setError(UI_TEXT.ERRORS.UPDATE_WATCHLIST);
    }
  }, [watchlistItems, loadWatchlist]);

  const isInWatchlist = useCallback((cryptoId: string) => {
    return watchlistItems.includes(cryptoId);
  }, [watchlistItems]);

  return {
    watchlistItems,
    watchlistData,
    error,
    loading,
    actions: {
      loadWatchlist,
      toggleWatchlistItem,
      isInWatchlist,
      clearError,
    },
  };
}; 