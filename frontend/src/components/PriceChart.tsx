import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { CryptoSnapshot } from '../types';

interface PriceChartProps {
  data: CryptoSnapshot[];
  symbol?: string;
  loading?: boolean;
}

export const PriceChart: React.FC<PriceChartProps> = React.memo(({ data, symbol, loading = false }) => {
  const chartData = data.map(snapshot => ({
    time: new Date(snapshot.scraped_at).toLocaleString(),
    timestamp: new Date(snapshot.scraped_at).getTime(),
    price: Number(snapshot.price),
    change: Number(snapshot.change_24h)
  })).reverse(); // Reverse to show oldest to newest

  const formatPrice = (price: number) => {
    if (price >= 1) return `$${price.toFixed(2)}`;
    if (price >= 0.01) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(8)}`;
  };

  const formatTimeShort = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor(diffMs / (1000 * 60));
    
    if (diffHours > 24) {
      return date.toLocaleDateString();
    } else if (diffHours > 0) {
      return `${diffHours}h ago`;
    } else {
      return `${diffMins}m ago`;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {symbol} Price History
        </h3>
        <div className="flex flex-col items-center justify-center h-64 text-gray-500">
          <div className="text-center">
            <div className="text-lg mb-2">📈</div>
            <div className="font-medium">No price data available</div>
            <div className="text-sm mt-1">
              Data will appear as the system collects price history.<br/>
              Scraping runs every minute, so check back soon!
            </div>
          </div>
        </div>
      </div>
    );
  }

  const latestPrice = chartData[chartData.length - 1]?.price || 0;
  const oldestPrice = chartData[0]?.price || 0;
  const priceChange = latestPrice - oldestPrice;
  const priceChangePercent = oldestPrice ? (priceChange / oldestPrice) * 100 : 0;


  const prices = chartData.map(d => d.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice;

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">
          {symbol} Price History
        </h3>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900">
            {formatPrice(latestPrice)}
          </div>
          <div className={`text-sm font-medium ${
            priceChange >= 0 ? 'text-green-600' : 'text-red-600'
          }`}>
            {priceChange >= 0 ? '+' : ''}{formatPrice(Math.abs(priceChange))} ({priceChangePercent.toFixed(2)}%)
          </div>
        </div>
      </div>

      {/* Data Range Info */}
      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Data Points</div>
            <div className="font-semibold">{chartData.length}</div>
          </div>
          <div>
            <div className="text-gray-500">High</div>
            <div className="font-semibold text-green-600">{formatPrice(maxPrice)}</div>
          </div>
          <div>
            <div className="text-gray-500">Low</div>
            <div className="font-semibold text-red-600">{formatPrice(minPrice)}</div>
          </div>
          <div>
            <div className="text-gray-500">Range</div>
            <div className="font-semibold">{formatPrice(priceRange)}</div>
          </div>
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis 
              dataKey="timestamp"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tick={{ fontSize: 12 }}
              tickFormatter={formatTimeShort}
            />
            <YAxis 
              domain={['dataMin - dataMax * 0.001', 'dataMax + dataMax * 0.001']}
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => formatPrice(value)}
            />
            <Tooltip 
              formatter={(value: number) => [formatPrice(value), 'Price']}
              labelFormatter={(timestamp) => new Date(timestamp).toLocaleString()}
            />
            <Line 
              type="monotone" 
              dataKey="price" 
              stroke="#3B82F6" 
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: '#3B82F6', strokeWidth: 2, fill: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 flex justify-between items-center text-xs text-gray-500">
        <div>
          {chartData.length > 0 && (
            <>Last updated: {formatTimeShort(chartData[chartData.length - 1].timestamp)}</>
          )}
        </div>
        <div>
          Showing {chartData.length} data points
          {chartData.length < 10 && (
            <span className="ml-2 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">
              More data needed for better visualization
            </span>
          )}
        </div>
      </div>
    </div>
  );
}); 