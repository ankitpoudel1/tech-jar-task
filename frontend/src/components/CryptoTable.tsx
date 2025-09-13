import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Star, Bell, ChevronLeft, ChevronRight } from 'lucide-react';
import AlertModal from './AlertModal';
import type { CryptoCurrency } from '../types';

interface CryptoTableProps {
  cryptos: CryptoCurrency[];
  onAddToWatchlist?: (crypto: CryptoCurrency) => void;
  watchlistItems?: string[];
  loading?: boolean;
  onCryptoSelect?: (crypto: CryptoCurrency) => void;
  selectedCrypto?: CryptoCurrency | null;
}

type SortField = 'rank' | 'name' | 'symbol' | 'price' | 'change_24h' | 'market_cap' | 'volume_24h';
type SortDirection = 'asc' | 'desc';

export const CryptoTable: React.FC<CryptoTableProps> = React.memo(({
  cryptos,
  onAddToWatchlist,
  watchlistItems = [],
  loading = false,
  onCryptoSelect,
  selectedCrypto
}) => {
  const [sortField, setSortField] = useState<SortField>('rank');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertCrypto, setAlertCrypto] = useState<CryptoCurrency | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [scrollPosition, setScrollPosition] = useState(0);
  
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const checkScrollPosition = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 5);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
      setScrollPosition((scrollLeft / Math.max(1, scrollWidth - clientWidth)) * 100);
    }
  };

  useEffect(() => {
    checkScrollPosition();
    const handleResize = () => checkScrollPosition();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [cryptos]);

  const scrollTable = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 250;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };

  const handleAlertClick = (crypto: CryptoCurrency) => {
    setAlertCrypto(crypto);
    setAlertModalOpen(true);
  };

  const handleCloseAlertModal = () => {
    setAlertModalOpen(false);
    setAlertCrypto(null);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedCryptos = useMemo(() => {
    return [...cryptos].sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else {
        comparison = (aValue as number) - (bValue as number);
      }
      
      return sortDirection === 'desc' ? -comparison : comparison;
    });
  }, [cryptos, sortField, sortDirection]);

  const topGainer = useMemo(() => {
    if (!cryptos.length) return null;
    return cryptos.reduce((max, crypto) => 
      Number(crypto.change_24h || 0) > Number(max.change_24h || 0) ? crypto : max, cryptos[0]
    );
  }, [cryptos]);

  const topLoser = useMemo(() => {
    if (!cryptos.length) return null;
    return cryptos.reduce((min, crypto) => 
      Number(crypto.change_24h || 0) < Number(min.change_24h || 0) ? crypto : min, cryptos[0]
    );
  }, [cryptos]);

  const formatNumber = (num: number, decimals = 2) => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(decimals)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(decimals)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(decimals)}K`;
    return `$${num.toFixed(decimals)}`;
  };

  const formatPrice = (price: number) => {
    if (price >= 1) return `$${price.toFixed(2)}`;
    if (price >= 0.01) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(8)}`;
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3" />;
    return sortDirection === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />;
  };

  if (loading && cryptos.length === 0) {
    return (
      <div className="animate-pulse p-4">
        <div className="space-y-3">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!loading && !cryptos.length) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-lg">No crypto data available</div>
        <div className="text-gray-500 text-sm mt-2">Please try refreshing the page</div>
      </div>
    );
  }

  return (
    <div>
      {/* Compact Market Summary */}
      {topGainer && topLoser && (
        <div className="bg-gradient-to-r from-blue-50 to-green-50 p-3 mb-3 rounded-lg border border-blue-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-sm">
              <span className="text-green-600 font-medium">
                📈 {topGainer.symbol} +{Number(topGainer.change_24h || 0).toFixed(2)}%
              </span>
              <span className="text-red-600 font-medium">
                📉 {topLoser.symbol} {Number(topLoser.change_24h || 0).toFixed(2)}%
              </span>
            </div>
            <span className="text-gray-500 text-xs">
              {cryptos[0]?.scraped_at ? new Date(cryptos[0].scraped_at).toLocaleTimeString() : 'Live'}
            </span>
          </div>
        </div>
      )}
      
      {/* Simplified Scroll Controls */}
      <div className="mb-3 px-1">
        <div className="flex items-center justify-between mb-1">
          {(canScrollLeft || canScrollRight) && (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => scrollTable('left')}
                disabled={!canScrollLeft}
                className={`p-1 rounded text-xs ${
                  canScrollLeft 
                    ? 'text-blue-600 hover:bg-blue-50' 
                    : 'text-gray-300 cursor-not-allowed'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => scrollTable('right')}
                disabled={!canScrollRight}
                className={`p-1 rounded text-xs ${
                  canScrollRight 
                    ? 'text-blue-600 hover:bg-blue-50' 
                    : 'text-gray-300 cursor-not-allowed'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          
          {(canScrollLeft || canScrollRight) && (
            <span className="text-xs text-blue-600">← Scroll for more columns →</span>
          )}
        </div>
        
        {/* Simple Progress Bar */}
        {(canScrollLeft || canScrollRight) && (
          <div className="h-0.5 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-500 rounded-full transition-all duration-300 ease-out" 
              style={{
                width: `${Math.max(15, Math.min(85, scrollPosition))}%`,
                marginLeft: `${scrollPosition}%`
              }}
            ></div>
          </div>
        )}
      </div>
      
      <div 
        ref={scrollContainerRef}
        className="overflow-x-auto scrollbar-thin scrollbar-track-gray-100 scrollbar-thumb-gray-300"
        onScroll={checkScrollPosition}
        style={{ scrollbarWidth: 'thin' }}
      >
        <table className="w-full min-w-[700px]">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                          <button
            onClick={() => handleSort('rank')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>#</span>
                  <SortIcon field="rank" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-40">
                          <button
            onClick={() => handleSort('name')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>Name</span>
                  <SortIcon field="name" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                          <button
            onClick={() => handleSort('price')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>Price</span>
                  <SortIcon field="price" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                          <button
            onClick={() => handleSort('change_24h')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>24h</span>
                  <SortIcon field="change_24h" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                          <button
            onClick={() => handleSort('market_cap')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>Mkt Cap</span>
                  <SortIcon field="market_cap" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                          <button
            onClick={() => handleSort('volume_24h')}
            className="flex items-center space-x-1 hover:text-gray-700 cursor-pointer"
          >
                  <span>Volume</span>
                  <SortIcon field="volume_24h" />
                </button>
              </th>
              <th className="px-2 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedCryptos.map((crypto) => (
              <tr 
                key={crypto.id} 
                className={`cursor-pointer transition-colors ${
                  selectedCrypto?.id === crypto.id 
                    ? 'bg-blue-50 border-l-2 border-blue-500' 
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => onCryptoSelect?.(crypto)}
              >
                <td className="px-2 py-2 whitespace-nowrap text-sm font-medium text-gray-500">
                  {crypto.rank}
                </td>
                <td className="px-2 py-2 w-40">
                  <div className="flex items-center">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {crypto.name}
                      </div>
                      <div className="text-xs text-gray-500 uppercase font-medium">
                        {crypto.symbol}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-900 font-medium">
                  {formatPrice(Number(crypto.price || 0))}
                </td>
                <td className="px-2 py-2 whitespace-nowrap text-sm">
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    Number(crypto.change_24h || 0) >= 0
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {Number(crypto.change_24h || 0) >= 0 ? '+' : ''}{Number(crypto.change_24h || 0).toFixed(1)}%
                  </span>
                </td>
                <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-900">
                  {formatNumber(Number(crypto.market_cap || 0))}
                </td>
                <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-900">
                  {formatNumber(Number(crypto.volume_24h || 0))}
                </td>
                <td className="px-2 py-2 whitespace-nowrap text-sm text-gray-500" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center space-x-1">
                    {onAddToWatchlist && (
                      <button
                        onClick={() => onAddToWatchlist(crypto)}
                        className={`p-1 rounded hover:bg-gray-100 transition-colors cursor-pointer ${
                          watchlistItems.includes(crypto.id) 
                            ? 'text-yellow-500' 
                            : 'text-gray-400 hover:text-yellow-500'
                        }`}
                        title={watchlistItems.includes(crypto.id) ? 'Remove from watchlist' : 'Add to watchlist'}
                      >
                        <Star className="w-3 h-3" fill={watchlistItems.includes(crypto.id) ? 'currentColor' : 'none'} />
                      </button>
                    )}
                    <button
                      onClick={() => handleAlertClick(crypto)}
                      className="p-1 rounded hover:bg-gray-100 text-blue-500 hover:text-blue-600 transition-colors cursor-pointer"
                      title="Create price alert"
                    >
                      <Bell className="w-3 h-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <AlertModal
        isOpen={alertModalOpen}
        onClose={handleCloseAlertModal}
        crypto={alertCrypto}
        onAlertCreated={handleCloseAlertModal}
      />
    </div>
  );
}); 