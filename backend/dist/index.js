"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cron = __importStar(require("node-cron"));
const dotenv = __importStar(require("dotenv"));
const scraper_1 = require("./services/scraper");
const alertMonitor_1 = require("./services/alertMonitor");
const server_1 = require("./websocket/server");
const crypto_1 = __importDefault(require("./routes/crypto"));
const analytics_1 = __importDefault(require("./routes/analytics"));
const watchlist_1 = __importDefault(require("./routes/watchlist"));
const alerts_1 = __importDefault(require("./routes/alerts"));
const users_1 = __importDefault(require("./routes/users"));
const auth_1 = __importDefault(require("./routes/auth"));
dotenv.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
const WS_PORT = parseInt(process.env.WEBSOCKET_PORT || '3002');
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use('/api/auth', auth_1.default);
app.use('/api/crypto', crypto_1.default);
app.use('/api/analytics', analytics_1.default);
app.use('/api/watchlist', watchlist_1.default);
app.use('/api/alerts', alerts_1.default);
app.use('/api/users', users_1.default);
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
const wsServer = new server_1.WebSocketServer(WS_PORT);
const cryptoScraper = new scraper_1.CryptoScraper();
const alertMonitor = new alertMonitor_1.AlertMonitor(wsServer);
const scrapingIntervalMinutes = parseFloat(process.env.SCRAPING_INTERVAL_MINUTES || '1');
// Perform initial scrape on startup to ensure data is available immediately
console.log('Performing initial crypto scrape on startup...');
cryptoScraper.scrapeAndSave()
    .then((cryptos) => {
    console.log(`Initial scrape completed: ${cryptos.length} cryptocurrencies loaded`);
    // Broadcast initial data to any connected clients
    const updateMessage = {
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
let cronExpression;
if (scrapingIntervalMinutes < 1) {
    // Convert to seconds for sub-minute intervals
    const intervalSeconds = Math.round(scrapingIntervalMinutes * 60);
    // Ensure minimum 10 seconds to avoid too frequent requests
    const safeIntervalSeconds = Math.max(intervalSeconds, 10);
    cronExpression = `*/${safeIntervalSeconds} * * * * *`; // Include seconds field
    console.log(`Scraping every ${safeIntervalSeconds} seconds`);
}
else {
    // Use minutes for intervals >= 1 minute
    const intervalMinutes = Math.round(scrapingIntervalMinutes);
    cronExpression = `*/${intervalMinutes} * * * *`;
    console.log(`Scraping every ${intervalMinutes} minute(s)`);
}
cron.schedule(cronExpression, async () => {
    try {
        console.log('Starting scheduled crypto scrape...');
        const cryptos = await cryptoScraper.scrapeAndSave();
        const updateMessage = {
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
    }
    catch (error) {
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
//# sourceMappingURL=index.js.map