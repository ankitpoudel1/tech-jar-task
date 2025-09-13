import React, { useState, useEffect } from 'react';

interface AlertNotification {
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
}

interface AlertNotificationsProps {
  socket: WebSocket | null;
}

const AlertNotifications: React.FC<AlertNotificationsProps> = ({ socket }) => {
  const [notifications, setNotifications] = useState<AlertNotification[]>([]);

  useEffect(() => {
    if (!socket) return;

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        
        if (data.type === 'alert_triggered') {
        
          const alertData = data.data || data;
          
      
          const createMessage = () => {
            const cryptoName = alertData.crypto_name || alertData.crypto?.name || 'Unknown Crypto';
            const conditionType = alertData.condition_type;
            const threshold = alertData.threshold_value;
            
            if (!conditionType) {
              return `${cryptoName} price alert triggered!`;
            }
            
            switch (conditionType) {
              case 'price_above':
                return `${cryptoName} price rose above $${threshold?.toLocaleString() || 'target'}`;
              case 'price_below':
                return `${cryptoName} price dropped below $${threshold?.toLocaleString() || 'target'}`;
              case 'change_above':
                return `${cryptoName} 24h change rose above ${threshold || 'target'}%`;
              case 'change_below':
                return `${cryptoName} 24h change dropped below ${threshold || 'target'}%`;
              default:
                return `${cryptoName} price alert triggered!`;
            }
          };

          const notification: AlertNotification = {
            id: `${Date.now()}-${Math.random()}`,
            message: createMessage(),
            crypto: {
              name: alertData.crypto_name || alertData.crypto?.name || 'Unknown Crypto',
              symbol: alertData.crypto_symbol || alertData.crypto?.symbol || 'UNKNOWN'
            },
            condition_type: alertData.condition_type,
            threshold_value: alertData.threshold_value,
            current_value: alertData.current_price || alertData.current_change,
            timestamp: new Date().toISOString()
          };

          setNotifications(prev => [notification, ...prev]);

    
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== notification.id));
          }, 10000);

    
          if (Notification.permission === 'granted') {
            new Notification(`Alert: ${data.crypto.symbol}`, {
              body: data.message,
              icon: '/vite.svg'
            });
          }
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    socket.addEventListener('message', handleMessage);

    return () => {
      socket.removeEventListener('message', handleMessage);
    };
  }, [socket]);


  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };



  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.filter(n => n && n.id).map((notification) => (
        <div
          key={notification.id}
          className="bg-white border-l-4 border-yellow-400 rounded-lg shadow-lg p-4 animate-slide-in-right"
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                <span className="font-semibold text-gray-900">Alert Triggered!</span>
              </div>
              
              <p className="text-sm text-gray-700 mb-2">
                {notification.message}
              </p>
              
              <div className="text-xs text-gray-500">
                {new Date(notification.timestamp).toLocaleTimeString()}
              </div>
            </div>
            
            <button
              onClick={() => removeNotification(notification.id)}
              className="ml-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Progress bar for auto-dismiss */}
          <div className="mt-3 bg-gray-200 rounded-full h-1">
            <div 
              className="bg-yellow-400 h-1 rounded-full animate-shrink" 
              style={{ animationDuration: '10s' }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AlertNotifications; 