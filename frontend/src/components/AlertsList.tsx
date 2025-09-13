import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { alertsAPI } from '../services/api';
import { Bell, Trash2, Plus, AlertCircle } from 'lucide-react';

interface Alert {
  id: string;
  crypto_id: string;
  condition_type: 'price_above' | 'price_below' | 'change_above' | 'change_below';
  threshold_value: number;
  created_at: string;
  triggered_at?: string;
  crypto?: {
    name: string;
    symbol: string;
  };
}

interface AlertsListProps {
  onCreateAlert?: () => void;
}

export const AlertsList: React.FC<AlertsListProps> = ({ onCreateAlert }) => {
  const { user } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    if (!user?.id) return;
    
    try {
      setLoading(true);
      setError(null);
      const response = await alertsAPI.getAlerts();
      if (response.success && response.data) {
        setAlerts(response.data);
      }
    } catch (error) {
      console.error('Error loading alerts:', error);
      setError('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  };

  const deleteAlert = async (alertId: string) => {
    try {
      await alertsAPI.deleteAlert(alertId);
      setAlerts(prev => prev.filter(alert => alert.id !== alertId));
    } catch (error) {
      console.error('Error deleting alert:', error);
      setError('Failed to delete alert');
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [user?.id]);

  const getConditionText = (alert: Alert) => {
    const { condition_type, threshold_value } = alert;
    switch (condition_type) {
      case 'price_above':
        return `Price rises above $${threshold_value.toLocaleString()}`;
      case 'price_below':
        return `Price drops below $${threshold_value.toLocaleString()}`;
      case 'change_above':
        return `24h change rises above ${threshold_value}%`;
      case 'change_below':
        return `24h change drops below ${threshold_value}%`;
      default:
        return 'Unknown condition';
    }
  };

  const getStatusBadge = (alert: Alert) => {
    if (alert.triggered_at) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Triggered
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
        Active
      </span>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <div className="flex items-center">
          <Bell className="h-5 w-5 text-blue-600 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900">
            My Alerts ({alerts.length})
          </h3>
        </div>
        {onCreateAlert && (
          <button
            onClick={onCreateAlert}
            className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
          >
            <Plus className="h-4 w-4 mr-1" />
            Create Alert
          </button>
        )}
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center">
              <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        )}

        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">No alerts configured</h4>
            <p className="text-gray-600 mb-4">
              Create alerts to get notified when your favorite cryptocurrencies reach specific price levels or changes.
            </p>
            {onCreateAlert && (
              <button
                onClick={onCreateAlert}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Alert
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div key={alert.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-medium text-gray-900">
                        {alert.crypto?.name || 'Unknown'} ({alert.crypto?.symbol || 'N/A'})
                      </h4>
                      {getStatusBadge(alert)}
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-2">
                      {getConditionText(alert)}
                    </p>
                    
                    <div className="flex items-center text-xs text-gray-500 space-x-4">
                      <span>
                        Created: {new Date(alert.created_at).toLocaleDateString()}
                      </span>
                      {alert.triggered_at && (
                        <span>
                          Triggered: {new Date(alert.triggered_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => deleteAlert(alert.id)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete alert"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}; 