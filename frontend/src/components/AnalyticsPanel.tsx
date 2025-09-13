import React from 'react';
import { TrendingUp, Activity, PieChart, Star, X } from 'lucide-react';
import type { Analytics, CryptoCurrency, Watchlist } from '../types';

interface AnalyticsPanelProps {
  analytics: Analytics | null;
  loading?: boolean;
  watchlistData?: Watchlist[]; // Updated to use watchlist data directly
  watchlistLoading?: boolean;
  onRemoveFromWatchlist?: (crypto: CryptoCurrency) => void;
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ 
  analytics, 
  loading = false, 
  watchlistData = [],
  watchlistLoading = false,
  onRemoveFromWatchlist
}) => {
  const formatNumber = (num: number, decimals = 2) => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(decimals)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(decimals)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(decimals)}K`;
    return `$${num.toFixed(decimals)}`;
  };


  const watchlistCryptos = watchlistData.filter(item => item.name && item.symbol);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Market Analytics</h2>
        <div className="text-gray-500 text-center py-8">
          Analytics data not available
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Market Analytics</h2>
      
      {/* Core Metrics - 5 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {/* 1. Average 24h Change */}
        <div className="bg-blue-50 p-4 rounded-lg">
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-blue-600">Market Average</p>
              <p className={`text-lg font-semibold ${
                analytics.average_24h_change >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {analytics.average_24h_change >= 0 ? '+' : ''}{analytics.average_24h_change.toFixed(2)}%
              </p>
              <p className="text-xs text-gray-500">24h change</p>
            </div>
          </div>
        </div>

        {/* 2. Highest Volume Coin */}
        <div className="bg-green-50 p-4 rounded-lg">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-green-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-green-600">Top Volume</p>
              <p className="text-lg font-semibold text-gray-900">{analytics.highest_volume_coin.symbol}</p>
              <p className="text-xs text-gray-500">{formatNumber(analytics.highest_volume_coin.volume)}</p>
            </div>
          </div>
        </div>

        {/* 3. Market Leader (Market Dominance #1) */}
        <div className="bg-purple-50 p-4 rounded-lg">
          <div className="flex items-center">
            <PieChart className="h-8 w-8 text-purple-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-purple-600">Market Leader</p>
              <p className="text-lg font-semibold text-gray-900">
                {analytics.market_dominance[0]?.symbol || 'N/A'}
              </p>
              <p className="text-xs text-gray-500">
                {analytics.market_dominance[0]?.dominance_percentage.toFixed(1)}% dominance
              </p>
            </div>
          </div>
        </div>

        {/* 4. Most Volatile */}
        <div className="bg-orange-50 p-4 rounded-lg">
          <div className="flex items-center">
            <Activity className="h-8 w-8 text-orange-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-orange-600">Most Volatile</p>
              <p className="text-lg font-semibold text-gray-900">
                {analytics.volatility_data[0]?.symbol || 'N/A'}
              </p>
              <p className="text-xs text-gray-500">
                {analytics.volatility_data[0]?.volatility_score.toFixed(1)}% volatility
              </p>
            </div>
          </div>
        </div>

        {/* 5. Watchlist Summary */}
        <div className="bg-yellow-50 p-4 rounded-lg">
          <div className="flex items-center">
            <Star className="h-8 w-8 text-yellow-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-yellow-600">My Watchlist</p>
              <p className="text-lg font-semibold text-gray-900">{watchlistData.length}</p>
              <p className="text-xs text-gray-500">tracked coins</p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Market Dominance (Top 3) */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
            <PieChart className="w-5 h-5 mr-2 text-purple-600" />
            Market Dominance (Top 3)
          </h3>
          <div className="space-y-3">
            {analytics.market_dominance.slice(0, 3).map((coin, index) => (
              <div key={coin.symbol} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold ${
                    index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : 'bg-orange-600'
                  }`}>
                    {index + 1}
                  </div>
                  <span className="ml-3 font-medium text-gray-900">{coin.symbol}</span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-gray-900">{coin.dominance_percentage.toFixed(1)}%</div>
                  <div className="text-xs text-gray-500">of total market cap</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Momentum Analysis (5 consecutive gains/losses) */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
            Momentum (5+ Consecutive)
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-medium text-green-600 mb-2">
                🚀 Consecutive Gainers
              </h4>
              <div className="space-y-1">
                {analytics.momentum_coins.gainers.slice(0, 3).map((symbol) => (
                  <div key={symbol} className="text-sm text-gray-700 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
                    {symbol}
                  </div>
                ))}
                {analytics.momentum_coins.gainers.length === 0 && (
                  <div className="text-sm text-gray-500 italic">None currently</div>
                )}
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-red-600 mb-2">
                📉 Consecutive Losers
              </h4>
              <div className="space-y-1">
                {analytics.momentum_coins.losers.slice(0, 3).map((symbol) => (
                  <div key={symbol} className="text-sm text-gray-700 bg-red-50 px-3 py-2 rounded-lg border border-red-200">
                    {symbol}
                  </div>
                ))}
                {analytics.momentum_coins.losers.length === 0 && (
                  <div className="text-sm text-gray-500 italic">None currently</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Watchlist Section */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
            <Star className="w-5 h-5 mr-2 text-yellow-600" />
            My Watchlist ({watchlistData.length})
          </h3>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {watchlistCryptos.slice(0, 8).map((item: Watchlist) => (
              <div key={item.crypto_id || item.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg group hover:bg-gray-100 transition-colors">
                <div className="flex-1">
                  <div className="font-medium text-sm">{item.symbol}</div>
                  <div className="text-xs text-gray-500 truncate max-w-[100px]">{item.name}</div>
                </div>
                <div className="text-right mr-2">
                  <div className="text-sm font-medium">${Number(item.price || 0).toFixed(2)}</div>
                  <div className={`text-xs ${
                    Number(item.change_24h || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {Number(item.change_24h || 0) >= 0 ? '+' : ''}{Number(item.change_24h || 0).toFixed(2)}%
                  </div>
                </div>
                {onRemoveFromWatchlist && (
                  <button
                    onClick={() => onRemoveFromWatchlist({
                      id: item.crypto_id || item.id || '',
                      symbol: item.symbol || '',
                      name: item.name || '',
                      price: item.price || 0,
                      change_24h: item.change_24h || 0,
                      market_cap: item.market_cap || 0,
                      volume_24h: item.volume_24h || 0,
                      rank: item.rank || 0,
                      scraped_at: ''
                    })}
                    className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-600 transition-all cursor-pointer"
                    title="Remove from watchlist"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {watchlistData.length === 0 && !watchlistLoading && (
              <div className="text-gray-500 text-center py-8 text-sm">
                No items in watchlist.<br />
                <span className="text-xs">Click the star icon in the table to add coins!</span>
              </div>
            )}
            {watchlistLoading && (
              <div className="text-gray-500 text-center py-8 text-sm">
                Loading watchlist...
              </div>
            )}
            {watchlistCryptos.length > 8 && (
              <div className="text-xs text-gray-500 text-center py-2">
                Showing 8 of {watchlistData.length} watchlist items
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}; 