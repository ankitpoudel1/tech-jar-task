import { useState, useCallback } from 'react';
import type { WebSocketMessage } from '../types';
import type { NotificationData, BannerNotification } from '../types/dashboard';
import { APP_CONFIG } from '../constants/app';
import { createDebugLogger } from '../utils/debug';

const debug = createDebugLogger('useNotifications');

export const useNotifications = () => {
  const [bannerNotifications, setBannerNotifications] = useState<BannerNotification[]>([]);
  const [persistentNotifications, setPersistentNotifications] = useState<NotificationData[]>([]);

  const createNotificationFromWebSocket = useCallback((message: WebSocketMessage): NotificationData => {
    const alertData = message.data;
    
    // Create user-friendly message based on alert type
    const createUserFriendlyMessage = () => {
      const cryptoName = alertData?.crypto_name || 'Unknown Crypto';
      const cryptoSymbol = alertData?.crypto_symbol || 'UNKNOWN';
      const conditionType = alertData?.condition_type;
      const threshold = alertData?.threshold_value;
      const currentValue = alertData?.current_price || alertData?.current_change;
      
      // Log for debugging in development
      if (process.env.NODE_ENV === 'development') {
        debug.log('Creating notification message', {
          cryptoName,
          cryptoSymbol,
          conditionType,
          threshold,
          currentValue,
          rawData: alertData
        });
      }
      
      // Handle missing or invalid condition types
      if (!conditionType) {
        return `${cryptoName} price alert triggered!`;
      }
      
      switch (conditionType) {
        case 'price_above':
          return `${cryptoName} price rose above $${threshold?.toLocaleString() || 'target'} (Current: $${currentValue?.toLocaleString() || 'unknown'})`;
        case 'price_below':
          return `${cryptoName} price dropped below $${threshold?.toLocaleString() || 'target'} (Current: $${currentValue?.toLocaleString() || 'unknown'})`;
        case 'change_above':
          return `${cryptoName} 24h change rose above ${threshold || 'target'}% (Current: ${currentValue?.toFixed(2) || 'unknown'}%)`;
        case 'change_below':
          return `${cryptoName} 24h change dropped below ${threshold || 'target'}% (Current: ${currentValue?.toFixed(2) || 'unknown'}%)`;
        default:
          // Log unexpected condition types for debugging
          if (process.env.NODE_ENV === 'development') {
            debug.warn('Unknown condition type:', conditionType);
          }
          return `${cryptoName} price alert triggered!`;
      }
    };
    
    return {
      id: `${Date.now()}-${Math.random()}`,
      message: createUserFriendlyMessage(),
      crypto: {
        name: alertData?.crypto_name || 'Unknown',
        symbol: alertData?.crypto_symbol || 'UNKNOWN',
      },
      condition_type: alertData?.condition_type || 'unknown',
      threshold_value: alertData?.threshold_value || 0,
      current_value: alertData?.current_price || alertData?.current_change || 0,
      timestamp: new Date().toISOString(),
      read: false,
    };
  }, []);

  const addAlertNotification = useCallback((message: WebSocketMessage) => {
    debug.log('Processing alert notification', message.data);
    
    const notificationData = createNotificationFromWebSocket(message);
    
    // Add to banner notifications (limited display)
    setBannerNotifications(prev => {
      const bannerNotification: BannerNotification = {
        type: 'alert_triggered',
        data: message.data,
        timestamp: message.timestamp,
      };
      return [bannerNotification, ...prev.slice(0, APP_CONFIG.MAX_BANNER_NOTIFICATIONS - 1)];
    });
    
    // Add to persistent notifications (dropdown)
    setPersistentNotifications(prev => {
      const updated = [notificationData, ...prev];
      // Keep only the latest notifications
      return updated.slice(0, APP_CONFIG.MAX_NOTIFICATION_HISTORY);
    });
    
    debug.log('Notification added successfully');
  }, [createNotificationFromWebSocket]);

  const dismissBannerNotification = useCallback((index: number) => {
    setBannerNotifications(prev => prev.filter((_, i) => i !== index));
    debug.log(`Banner notification ${index} dismissed`);
  }, []);

  const markAsRead = useCallback((id: string) => {
    setPersistentNotifications(prev =>
      prev.map(notif =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
    debug.log(`Notification ${id} marked as read`);
  }, []);

  const clearAllNotifications = useCallback(() => {
    setPersistentNotifications([]);
    debug.log('All persistent notifications cleared');
  }, []);

  const removeNotification = useCallback((id: string) => {
    setPersistentNotifications(prev => prev.filter(notif => notif.id !== id));
    debug.log(`Notification ${id} removed`);
  }, []);

  const getUnreadCount = useCallback(() => {
    return persistentNotifications.filter(notif => !notif.read).length;
  }, [persistentNotifications]);

  return {
    bannerNotifications,
    persistentNotifications,
    unreadCount: getUnreadCount(),
    actions: {
      addAlertNotification,
      dismissBannerNotification,
      markAsRead,
      clearAllNotifications,
      removeNotification,
    },
  };
}; 