"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CryptoScraper = void 0;
const axios_1 = __importDefault(require("axios"));
const prisma_1 = __importDefault(require("../database/prisma"));
const validation_1 = require("../utils/validation");
class CryptoScraper {
    constructor() {
        this.isScrapingInProgress = false;
        this.baseUrl = process.env.LIVECOINWATCH_URL || 'https://www.livecoinwatch.com';
        this.apiUrl = process.env.LIVECOINWATCH_API_URL || 'https://http-api.livecoinwatch.com';
    }
    getScrapingStatus() {
        return this.isScrapingInProgress;
    }
    async scrapeTop200Cryptos() {
        try {
            // Use LiveCoinWatch's public API endpoint to get exactly 200 cryptocurrencies
            const apiEndpoint = `${this.apiUrl}/coins?offset=0&limit=200&sort=rank&order=ascending&currency=USD&platforms=`;
            const response = await axios_1.default.get(apiEndpoint, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept': 'application/json, text/plain, */*',
                    'Accept-Language': 'en-US,en;q=0.9',
                },
                timeout: 30000
            });
            // Validate the API response structure
            const { error: validationError, value: validatedData } = (0, validation_1.validateLiveCoinWatchResponse)(response.data);
            if (validationError) {
                throw new Error(`Invalid API response from LiveCoinWatch: ${validationError.message}`);
            }
            const coinsData = validatedData.data;
            // Transform API data to our format
            const cryptos = coinsData
                .filter((coin) => coin.rank &&
                coin.rank <= 200 && // Top 200 cryptocurrencies by rank
                coin.price > 0 && // Must have valid price
                coin.code && // Must have valid symbol
                coin.name // Must have valid name
            )
                .map((coin) => {
                // Calculate 24h change percentage from delta.day (which is a ratio)
                let change24h = 0;
                if (coin.delta && typeof coin.delta.day === 'number') {
                    // delta.day is a ratio like 1.0216 for +2.16% change
                    // Convert to percentage: (ratio - 1) * 100
                    change24h = (coin.delta.day - 1) * 100;
                }
                return {
                    name: coin.name,
                    symbol: coin.code,
                    price: Number(coin.price) || 0,
                    change_24h: Number(change24h.toFixed(4)) || 0,
                    market_cap: Number(coin.cap) || 0,
                    volume_24h: Number(coin.volume) || 0,
                    rank: Number(coin.rank) || 999999
                };
            })
                .sort((a, b) => a.rank - b.rank); // Sort by rank
            return cryptos;
        }
        catch (error) {
            console.error('Error accessing LiveCoinWatch API:', error instanceof Error ? error.message : String(error));
            // Return empty array if API fails - no HTML fallback
            return [];
        }
    }
    parseNumberWithSuffix(text) {
        if (!text || text === '--' || text === 'N/A')
            return 0;
        const cleanText = text.replace(/[$,\s]/g, '').toLowerCase();
        const numMatch = cleanText.match(/^([0-9.]+)([a-z]?)$/);
        if (!numMatch)
            return 0;
        const num = parseFloat(numMatch[1]);
        const suffix = numMatch[2];
        switch (suffix) {
            case 't': return num * 1e12;
            case 'b': return num * 1e9;
            case 'm': return num * 1e6;
            case 'k': return num * 1e3;
            default: return num;
        }
    }
    async scrapeAndSave() {
        // Prevent concurrent scraping operations
        if (this.isScrapingInProgress) {
            return [];
        }
        this.isScrapingInProgress = true;
        try {
            const scrapedData = await this.scrapeTop200Cryptos();
            if (scrapedData.length === 0) {
                return [];
            }
            const savedCryptos = [];
            // Use a single timestamp for all snapshots in this scrape
            const scrapedAt = new Date();
            // Process all cryptocurrencies in a single transaction to ensure atomicity
            await prisma_1.default.$transaction(async (tx) => {
                for (const crypto of scrapedData) {
                    try {
                        // Find or create cryptocurrency
                        let cryptoCurrency = await tx.cryptoCurrency.findUnique({
                            where: { symbol: crypto.symbol }
                        });
                        if (!cryptoCurrency) {
                            cryptoCurrency = await tx.cryptoCurrency.create({
                                data: {
                                    name: crypto.name,
                                    symbol: crypto.symbol
                                }
                            });
                        }
                        // Create snapshot with the same timestamp for all coins
                        await tx.cryptoSnapshot.create({
                            data: {
                                cryptoId: cryptoCurrency.id,
                                price: crypto.price,
                                change24h: crypto.change_24h,
                                marketCap: BigInt(crypto.market_cap),
                                volume24h: BigInt(crypto.volume_24h),
                                rank: crypto.rank,
                                scrapedAt: scrapedAt
                            }
                        });
                        savedCryptos.push({
                            id: cryptoCurrency.id,
                            name: cryptoCurrency.name,
                            symbol: cryptoCurrency.symbol,
                            createdAt: cryptoCurrency.createdAt,
                            updatedAt: cryptoCurrency.updatedAt
                        });
                    }
                    catch (error) {
                        console.error(`Error saving crypto ${crypto.symbol}:`, error);
                        // Don't throw here to avoid rolling back the entire transaction for one coin
                    }
                }
            });
            return savedCryptos;
        }
        catch (error) {
            console.error('Error in scrapeAndSave:', error);
            return [];
        }
        finally {
            this.isScrapingInProgress = false;
        }
    }
}
exports.CryptoScraper = CryptoScraper;
//# sourceMappingURL=scraper.js.map