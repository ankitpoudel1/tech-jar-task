import React, { useEffect, useState, useCallback } from 'react';
import { CryptoTable } from './CryptoTable';
import { PriceChart } from './PriceChart';
import { AnalyticsPanel } from './AnalyticsPanel';
import { AlertsModal } from './AlertsModal';
import AlertNotifications from './AlertNotifications';
import NotificationDropdown from './NotificationDropdown';
import { UserProfile } from './UserProfile';
import { ErrorBoundary } from './ErrorBoundary';

import { useWebSocket } from '../hooks/useWebSocket';
import { useCryptoData } from '../hooks/useCryptoData';
import { useWatchlist } from '../hooks/useWatchlist';
import { useNotifications } from '../hooks/useNotifications';
import { usePagination } from '../hooks/usePagination';

import type { WebSocketMessage } from '../types';
import { Bell, TrendingUp, WifiOff } from 'lucide-react';
import { APP_CONFIG, UI_TEXT } from '../constants/app';
import { createDebugLogger } from '../utils/debug';

const debug = createDebugLogger('Dashboard');

export const Dashboard: React.FC = () => {
  const [showAlertsModal, setShowAlertsModal] = useState(false);

  
  // Custom hooks for state management
  const cryptoData = useCryptoData();
  const watchlist = useWatchlist();
  const notifications = useNotifications();


  const pagination = usePagination({
    currentPage: cryptoData.data.currentPage,
    totalPages: cryptoData.data.totalPages,
    totalCount: cryptoData.data.totalCount,
    onPageChange: cryptoData.actions.loadCryptos,
    loading: cryptoData.loading.cryptos,
  });


  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    debug.log('WebSocket message received', message);
    
    try {
      switch (message.type) {
        case 'snapshot_update':
          cryptoData.actions.updateCryptosFromWebSocket();
          break;
        case 'alert_triggered':
          notifications.actions.addAlertNotification(message);
          break;
        case 'connection':
          debug.log('WebSocket connected successfully');
          cryptoData.actions.clearError();
          break;
        default:
          debug.log('Unknown WebSocket message type:', message.type);
      }
    } catch (error) {
      debug.error('Error handling WebSocket message:', error);
    }
  }, []); // Remove action dependencies to prevent infinite recreation


  const handleWebSocketError = useCallback((error: Event) => {
    debug.log('WebSocket error:', error);

    if (cryptoData.data.cryptos.length === 0 && !cryptoData.data.analytics) {
      cryptoData.actions.clearError();
    }
  }, []);

  const handleWebSocketOpen = useCallback(() => {
    debug.log('WebSocket opened');
    cryptoData.actions.clearError();
  }, []);

  const handleWebSocketClose = useCallback(() => {
    debug.log('WebSocket closed');
  }, []);


  const { socket } = useWebSocket({
    url: APP_CONFIG.WEBSOCKET_URL,
    onMessage: handleWebSocketMessage,
    onError: handleWebSocketError,
    onOpen: handleWebSocketOpen,
    onClose: handleWebSocketClose,
  });




  useEffect(() => {
    if (cryptoData.refs.isInitialLoad.current) {
      debug.log('Initial load starting');
      cryptoData.refs.isInitialLoad.current = false;
      
      const initializeData = async () => {
        await Promise.allSettled([
          cryptoData.actions.loadCryptos(),
          cryptoData.actions.loadAnalytics(),
          watchlist.actions.loadWatchlist(),
        ]);
      };
      
      initializeData();
    }
  }, []);


  useEffect(() => {
    if (cryptoData.data.selectedCrypto?.id) {
      debug.log('Selected crypto changed, loading price history', cryptoData.data.selectedCrypto.symbol);
      cryptoData.actions.loadPriceHistory(cryptoData.data.selectedCrypto.id);
    }
  }, [cryptoData.data.selectedCrypto?.id]);

  const hasCriticalError = cryptoData.error.type === 'critical' && 
                          !cryptoData.data.cryptos.length && 
                          !cryptoData.data.analytics;

  if (hasCriticalError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">{UI_TEXT.ERRORS.GENERIC}</h2>
            <p className="text-gray-600 mb-4">{cryptoData.error.message}</p>
            <button
              onClick={() => {
                cryptoData.actions.clearError();
                cryptoData.actions.loadCryptos();
                cryptoData.actions.loadAnalytics();
                watchlist.actions.loadWatchlist();
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
  
        <header className="bg-white bg-opacity-90 backdrop-blur-md shadow-lg border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 xl:px-8">
            <div className="flex justify-between items-center h-14 sm:h-16">
              <div className="flex items-center">
                <div className="p-1.5 sm:p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg mr-2 sm:mr-3">
                  <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
                </div>
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  <span className="hidden sm:inline">{UI_TEXT.APP_NAME}</span>
                  <span className="sm:hidden">{UI_TEXT.APP_NAME_SHORT}</span>
                </h1>
              </div>
              
              <div className="flex items-center space-x-2 sm:space-x-3 lg:space-x-4">
                <NotificationDropdown
                  notifications={notifications.persistentNotifications}
                  onMarkAsRead={notifications.actions.markAsRead}
                  onClearAll={notifications.actions.clearAllNotifications}
                  onRemoveNotification={notifications.actions.removeNotification}
                  onConfigureAlerts={() => setShowAlertsModal(true)}
                />

                <UserProfile />
              </div>
            </div>
          </div>
        </header>


        {notifications.bannerNotifications.length > 0 && (
          <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-b border-yellow-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
              <div className="space-y-2">
                {notifications.bannerNotifications.slice(0, APP_CONFIG.MAX_BANNER_NOTIFICATIONS).map((notification, index) => (
                  <div key={index} className="flex items-center justify-between bg-white bg-opacity-70 px-4 py-3 rounded-lg shadow-lg border border-yellow-200">
                    <div className="flex items-center">
                      <div className="p-1 bg-yellow-500 rounded-full mr-3">
                        <Bell className="h-3 w-3 text-white" />
                      </div>
                      <span className="text-sm font-medium text-yellow-800">
                        {(() => {
                          const data = notification.data;
                          if (!data?.crypto_name || !data?.crypto_symbol) {
                            return 'Price alert triggered!';
                          }
                          
                          const cryptoName = data.crypto_name;
                          const threshold = data.threshold_value;
                          
                          switch (data.condition_type) {
                            case 'price_above':
                              return `${cryptoName} price rose above $${threshold?.toLocaleString()}`;
                            case 'price_below':
                              return `${cryptoName} price dropped below $${threshold?.toLocaleString()}`;
                            case 'change_above':
                              return `${cryptoName} 24h change rose above ${threshold}%`;
                            case 'change_below':
                              return `${cryptoName} 24h change dropped below ${threshold}%`;
                            default:
                              return `${cryptoName} alert triggered!`;
                          }
                        })()}
                      </span>
                    </div>
                    <button
                      onClick={() => notifications.actions.dismissBannerNotification(index)}
                      className="p-1 text-yellow-600 hover:text-yellow-800 hover:bg-yellow-200 rounded-full transition-colors cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <main className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 lg:py-8">
          <div className="space-y-6">
    
            {cryptoData.error.message?.includes('WebSocket') && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <WifiOff className="h-4 w-4 text-yellow-600" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-yellow-800">
                      {UI_TEXT.NOTIFICATIONS.REAL_TIME_UNAVAILABLE}
                    </p>
                  </div>
                  <div className="ml-auto">
                    <button
                      onClick={cryptoData.actions.clearError}
                      className="text-yellow-600 hover:text-yellow-800 cursor-pointer transition-colors"
                    >
                      ×
                    </button>
                  </div>
                </div>
              </div>
            )}
            
    
            <AnalyticsPanel 
              analytics={cryptoData.data.analytics} 
              loading={cryptoData.loading.analytics}
              watchlistData={watchlist.watchlistData}
              watchlistLoading={watchlist.loading}
              onRemoveFromWatchlist={watchlist.actions.toggleWatchlistItem}
            />
            
    
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg shadow-md h-fit">

                  <div className="px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Top Cryptocurrencies ({pagination.totalCount} total)
                      </h2>
                      <p className="text-sm text-gray-600">
                        Showing page {pagination.currentPage} of {pagination.totalPages} ({cryptoData.data.cryptos.length} entries)
                      </p>
                    </div>
                    
  
                    <div className="flex items-center space-x-1 flex-wrap gap-1">
                      <button
                        onClick={pagination.previousPage}
                        disabled={!pagination.canGoPrevious}
                        className={`px-3 py-1 rounded-md text-sm transition-colors ${
                          !pagination.canGoPrevious
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                        }`}
                      >
                        Previous
                      </button>
                      
                      {pagination.pageNumbers.map((pageNum, index) => (
                        <button
                          key={index}
                          onClick={() => typeof pageNum === 'number' ? pagination.goToPage(pageNum) : undefined}
                          disabled={pageNum === '...' || cryptoData.loading.cryptos}
                          className={`px-3 py-1 rounded-md text-sm transition-colors ${
                            pageNum === pagination.currentPage
                              ? 'bg-blue-600 text-white cursor-default'
                              : pageNum === '...'
                              ? 'bg-transparent text-gray-400 cursor-default'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 cursor-pointer'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                      
                      <button
                        onClick={pagination.nextPage}
                        disabled={!pagination.canGoNext}
                        className={`px-3 py-1 rounded-md text-sm transition-colors ${
                          !pagination.canGoNext
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                        }`}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                  
                  <div className="max-h-[600px] overflow-auto">
                    <CryptoTable
                      cryptos={cryptoData.data.cryptos}
                      onAddToWatchlist={watchlist.actions.toggleWatchlistItem}
                      watchlistItems={watchlist.watchlistItems}
                      loading={cryptoData.loading.cryptos}
                      onCryptoSelect={cryptoData.actions.setSelectedCrypto}
                      selectedCrypto={cryptoData.data.selectedCrypto}
                    />
                  </div>
                </div>
              </div>
              
              
              <div className="lg:col-span-1">
                <div className="sticky top-24">
                  {!cryptoData.data.selectedCrypto ? (
                    <div className="bg-white rounded-lg shadow-md p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Price Chart</h3>
                      <p className="text-gray-500 text-center py-8">
                        {UI_TEXT.LOADING.SELECT_CRYPTO}
                      </p>
                    </div>
                  ) : (
                    <PriceChart 
                      data={cryptoData.data.priceHistory}
                      symbol={cryptoData.data.selectedCrypto?.symbol || ''}
                      loading={cryptoData.loading.chart}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
        
        <AlertNotifications socket={socket} />
        
        <AlertsModal 
          isOpen={showAlertsModal}
          onClose={() => setShowAlertsModal(false)}
        />
      </div>
    </ErrorBoundary>
  );
}; 