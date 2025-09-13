import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { alertsAPI } from '../services/api';
import { X, Bell } from 'lucide-react';

interface Crypto {
  id: string;
  name: string;
  symbol: string;
  price: number;
  change_24h: number;
}

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  crypto: Crypto | null;
  onAlertCreated?: () => void;
}

const AlertModal: React.FC<AlertModalProps> = ({ isOpen, onClose, crypto, onAlertCreated }) => {
  const { user } = useAuth();
  const [conditionType, setConditionType] = useState<'price_above' | 'price_below' | 'change_above' | 'change_below'>('price_above');
  const [thresholdValue, setThresholdValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !crypto || !thresholdValue) return;

    try {
      setLoading(true);
      setError(null);

      await alertsAPI.createAlert({
        crypto_id: crypto.id,
        condition_type: conditionType,
        threshold_value: parseFloat(thresholdValue)
      });

  
      setThresholdValue('');
      setConditionType('price_above');
      
  
      onAlertCreated?.();
      
  
      onClose();
    } catch (error) {
      console.error('Error creating alert:', error);
      setError('Failed to create alert');
    } finally {
      setLoading(false);
    }
  };

  const getThresholdPlaceholder = () => {
    if (!crypto) return '';
    
    switch (conditionType) {
      case 'price_above':
        return `e.g., ${(crypto.price * 1.1).toFixed(2)}`;
      case 'price_below':
        return `e.g., ${(crypto.price * 0.9).toFixed(2)}`;
      case 'change_above':
        return 'e.g., 5.0';
      case 'change_below':
        return 'e.g., -3.0';
      default:
        return '';
    }
  };

  const getCurrentValue = () => {
    if (!crypto) return '';
    return conditionType.includes('price') 
      ? `$${crypto.price.toLocaleString()}` 
      : `${crypto.change_24h.toFixed(2)}%`;
  };

  if (!isOpen || !crypto) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
  
      <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={onClose}></div>
      

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full mx-auto transform transition-all">
  
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Bell className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Create Alert</h3>
                <p className="text-sm text-gray-600">{crypto.name} ({crypto.symbol})</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

  
          <form onSubmit={handleSubmit} className="p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                {error}
              </div>
            )}

            
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-600">Current Value</div>
              <div className="text-lg font-semibold text-gray-900">
                Price: ${crypto.price.toLocaleString()} | 
                24h Change: <span className={crypto.change_24h >= 0 ? 'text-green-600' : 'text-red-600'}>
                  {crypto.change_24h >= 0 ? '+' : ''}{crypto.change_24h.toFixed(2)}%
                </span>
              </div>
            </div>

            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Alert Condition
              </label>
              <select
                value={conditionType}
                onChange={(e) => setConditionType(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="price_above">Price rises above</option>
                <option value="price_below">Price drops below</option>
                <option value="change_above">24h change rises above</option>
                <option value="change_below">24h change drops below</option>
              </select>
            </div>

            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Threshold Value {conditionType.includes('price') ? '($)' : '(%)'}
              </label>
              <input
                type="number"
                step={conditionType.includes('price') ? '0.01' : '0.1'}
                value={thresholdValue}
                onChange={(e) => setThresholdValue(e.target.value)}
                placeholder={getThresholdPlaceholder()}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              />
              <div className="mt-1 text-xs text-gray-500">
                Current: {getCurrentValue()}
              </div>
            </div>

            
            {thresholdValue && (
              <div className="mb-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm font-medium text-blue-900">Alert Preview:</div>
                <div className="text-sm text-blue-700">
                  Notify me when {crypto.symbol} {' '}
                  {conditionType === 'price_above' && `price rises above $${parseFloat(thresholdValue).toLocaleString()}`}
                  {conditionType === 'price_below' && `price drops below $${parseFloat(thresholdValue).toLocaleString()}`}
                  {conditionType === 'change_above' && `24h change rises above ${thresholdValue}%`}
                  {conditionType === 'change_below' && `24h change drops below ${thresholdValue}%`}
                </div>
              </div>
            )}

            
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={loading || !thresholdValue}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {loading ? 'Creating...' : 'Create Alert'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AlertModal; 