import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import * as cron from 'node-cron';
import * as dotenv from 'dotenv';

import { CryptoScraper } from './services/scraper';
import { AlertMonitor } from './services/alertMonitor';
import { WebSocketServer } from './websocket/server';
import { WebSocketMessage } from './types';

import cryptoRoutes from './routes/crypto';
import analyticsRoutes from './routes/analytics';
import watchlistRoutes from './routes/watchlist';
import alertsRoutes from './routes/alerts';
import usersRoutes from './routes/users';
import authRoutes from './routes/auth';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const WS_PORT = parseInt(process.env.WEBSOCKET_PORT || '3002');

app.use(helmet());
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/crypto', cryptoRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/watchlist', watchlistRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/users', usersRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date(),
    services: {
      api: 'running',
      websocket: 'running',
      database: 'connected'
    }
  });
});

const wsServer = new WebSocketServer(WS_PORT);
const cryptoScraper = new CryptoScraper();
const alertMonitor = new AlertMonitor(wsServer);

const scrapingIntervalMinutes = parseFloat(process.env.SCRAPING_INTERVAL_MINUTES || '1');

// Perform initial scrape on startup to ensure data is available immediately
console.log('Performing initial crypto scrape on startup...');
cryptoScraper.scrapeAndSave()
  .then((cryptos) => {
    console.log(`Initial scrape completed: ${cryptos.length} cryptocurrencies loaded`);
    
    // Broadcast initial data to any connected clients
    const updateMessage: WebSocketMessage = {
      type: 'snapshot_update',
      data: {
        count: cryptos.length,
        timestamp: new Date(),
        latest: cryptos.slice(0, 10)
      },
      timestamp: new Date()
    };
    
    wsServer.broadcastUpdate(updateMessage);
  })
  .catch((error) => {
    console.error('Initial scrape failed:', error);
    console.log('Will retry on next scheduled scrape...');
  });

// Handle sub-minute intervals using seconds, otherwise use minutes
let cronExpression: string;
if (scrapingIntervalMinutes < 1) {
  // Convert to seconds for sub-minute intervals
  const intervalSeconds = Math.round(scrapingIntervalMinutes * 60);
  // Ensure minimum 10 seconds to avoid too frequent requests
  const safeIntervalSeconds = Math.max(intervalSeconds, 10);
  cronExpression = `*/${safeIntervalSeconds} * * * * *`; // Include seconds field
  console.log(`Scraping every ${safeIntervalSeconds} seconds`);
} else {
  // Use minutes for intervals >= 1 minute
  const intervalMinutes = Math.round(scrapingIntervalMinutes);
  cronExpression = `*/${intervalMinutes} * * * *`;
  console.log(`Scraping every ${intervalMinutes} minute(s)`);
}

cron.schedule(cronExpression, async () => {
  try {
    console.log('Starting scheduled crypto scrape...');
    const cryptos = await cryptoScraper.scrapeAndSave();
    
    const updateMessage: WebSocketMessage = {
      type: 'snapshot_update',
      data: {
        count: cryptos.length,
        timestamp: new Date(),
        latest: cryptos.slice(0, 10)
      },
      timestamp: new Date()
    };
    
    wsServer.broadcastUpdate(updateMessage);
    
    await alertMonitor.checkAlerts();
    
    console.log(`Scraping completed. Broadcasting to ${wsServer.getClientCount()} clients`);
  } catch (error) {
    console.error('Error during scheduled scraping:', error);
  }
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  wsServer.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  wsServer.close();
  process.exit(0);
});

app.listen(PORT, () => {
  console.log(`API Server running on port ${PORT}`);
  console.log(`WebSocket Server running on port ${WS_PORT}`);
  console.log(`Scraping interval: ${scrapingIntervalMinutes} minute(s)`);
}); 