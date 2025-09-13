import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { alertsAPI } from '../services/api';
import { Bell, Trash2, AlertCircle, X } from 'lucide-react';

interface Alert {
  id: string;
  crypto_id: string;
  condition_type: 'price_above' | 'price_below' | 'change_above' | 'change_below';
  threshold_value: number;
  created_at: string;
  triggered_at?: string;
  crypto_name?: string;
  crypto_symbol?: string;
}

interface AlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({ isOpen, onClose }) => {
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
      
        const activeAlerts = response.data.filter(alert => !alert.triggered_at);
        setAlerts(activeAlerts);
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
    if (isOpen) {
      loadAlerts();
    }
  }, [isOpen, user?.id]);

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

  const getStatusBadge = () => {
    return (
      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
        Active
      </span>
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
  
      <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity cursor-pointer" onClick={onClose}></div>
      

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-xl shadow-xl max-w-4xl w-full mx-auto transform transition-all">
  
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Bell className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">My Alerts</h3>
                <p className="text-sm text-gray-600">{alerts.length} active alert{alerts.length !== 1 ? 's' : ''}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

  
          <div className="p-6 max-h-[60vh] overflow-y-auto">
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-center">
                  <AlertCircle className="h-4 w-4 text-red-600 mr-2" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            )}

            {loading ? (
              <div className="animate-pulse space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-20 bg-gray-200 rounded-lg"></div>
                ))}
              </div>
            ) : alerts.length === 0 ? (
              <div className="text-center py-12">
                <Bell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">No alerts configured</h4>
                <p className="text-gray-600">
                  You don't have any alerts set up yet. Alerts will appear here once configured.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div key={alert.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-medium text-gray-900">
                            {alert.crypto_name || 'Unknown'} ({alert.crypto_symbol || 'N/A'})
                          </h4>
                          {getStatusBadge()}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-2">
                          {getConditionText(alert)}
                        </p>
                        
                        <div className="flex items-center text-xs text-gray-500 space-x-4">
                          <span>
                            Created: {new Date(alert.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => deleteAlert(alert.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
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
      </div>


    </div>
  );
}; 