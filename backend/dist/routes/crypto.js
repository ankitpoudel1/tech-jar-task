"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../database/prisma"));
const validation_1 = require("../utils/validation");
const validation_2 = require("../utils/validation");
const schemas_1 = require("../utils/schemas");
const router = (0, express_1.Router)();
router.get('/latest', async (req, res) => {
    try {
        // Validate pagination parameters
        const { error, value } = (0, schemas_1.validatePagination)(req.query);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { page, limit } = value;
        const skip = (page - 1) * limit;
        const latestScrapedAt = await prisma_1.default.cryptoSnapshot.findFirst({
            select: { scrapedAt: true },
            orderBy: { scrapedAt: 'desc' }
        });
        if (!latestScrapedAt) {
            return res.json({
                success: true,
                data: {
                    cryptos: [],
                    pagination: { page, limit, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
                    message: 'No crypto data available yet. Initial scraping may be in progress.'
                },
                timestamp: new Date()
            });
        }
        // Add some logging to help debug timing issues
        console.log(`🔍 Fetching cryptos for timestamp: ${latestScrapedAt.scrapedAt}, page: ${page}, limit: ${limit}`);
        const cryptos = await prisma_1.default.cryptoSnapshot.findMany({
            where: { scrapedAt: latestScrapedAt.scrapedAt },
            include: { crypto: true },
            orderBy: { rank: 'asc' },
            skip: skip,
            take: limit
        });
        console.log(`Fetched ${cryptos.length} cryptos for page ${page}`);
        // Get total count for pagination
        const total = await prisma_1.default.cryptoSnapshot.count({
            where: { scrapedAt: latestScrapedAt.scrapedAt }
        });
        console.log(`Total cryptos available: ${total}`);
        const totalPages = Math.ceil(total / limit);
        const response = {
            success: true,
            data: {
                cryptos: cryptos.map((snapshot) => ({
                    id: snapshot.crypto.id,
                    name: snapshot.crypto.name,
                    symbol: snapshot.crypto.symbol,
                    price: Number(snapshot.price),
                    change_24h: Number(snapshot.change24h),
                    market_cap: Number(snapshot.marketCap),
                    volume_24h: Number(snapshot.volume24h),
                    rank: snapshot.rank,
                    scraped_at: snapshot.scrapedAt
                })),
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error fetching latest cryptos:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
router.get('/history/:crypto_id', (0, validation_1.validateParams)(validation_2.cryptoParamsSchema), async (req, res) => {
    try {
        const { crypto_id } = req.params;
        // Validate pagination parameters
        const { error, value } = (0, schemas_1.validatePagination)(req.query);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { page, limit } = value;
        const { start_date, end_date } = req.query;
        const skip = (page - 1) * limit;
        const whereConditions = { cryptoId: crypto_id };
        if (start_date) {
            whereConditions.scrapedAt = { ...whereConditions.scrapedAt, gte: new Date(start_date.toString()) };
        }
        if (end_date) {
            whereConditions.scrapedAt = { ...whereConditions.scrapedAt, lte: new Date(end_date.toString()) };
        }
        const [snapshots, total] = await Promise.all([
            prisma_1.default.cryptoSnapshot.findMany({
                where: whereConditions,
                include: { crypto: true },
                orderBy: { scrapedAt: 'desc' },
                skip,
                take: limit
            }),
            prisma_1.default.cryptoSnapshot.count({
                where: whereConditions
            })
        ]);
        const totalPages = Math.ceil(total / limit);
        const response = {
            success: true,
            data: {
                history: snapshots.map((snapshot) => ({
                    id: snapshot.id,
                    price: Number(snapshot.price),
                    change_24h: Number(snapshot.change24h),
                    market_cap: Number(snapshot.marketCap),
                    volume_24h: Number(snapshot.volume24h),
                    rank: snapshot.rank,
                    scraped_at: snapshot.scrapedAt,
                    name: snapshot.crypto.name,
                    symbol: snapshot.crypto.symbol
                })),
                pagination: {
                    page: page,
                    limit: limit,
                    total,
                    totalPages,
                    hasNext: page < totalPages,
                    hasPrev: page > 1
                }
            },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error fetching crypto history:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
router.get('/search/:symbol', async (req, res) => {
    try {
        const { symbol } = req.params;
        const cryptos = await prisma_1.default.cryptoCurrency.findMany({
            where: {
                symbol: {
                    contains: symbol.toUpperCase(),
                    mode: 'insensitive'
                }
            },
            include: {
                snapshots: {
                    orderBy: { scrapedAt: 'desc' },
                    take: 1
                }
            },
            orderBy: { symbol: 'asc' }
        });
        const response = {
            success: true,
            data: cryptos.map((crypto) => {
                const latestSnapshot = crypto.snapshots[0];
                return {
                    id: crypto.id,
                    name: crypto.name,
                    symbol: crypto.symbol,
                    price: latestSnapshot ? Number(latestSnapshot.price) : null,
                    change_24h: latestSnapshot ? Number(latestSnapshot.change24h) : null,
                    market_cap: latestSnapshot ? Number(latestSnapshot.marketCap) : null,
                    volume_24h: latestSnapshot ? Number(latestSnapshot.volume24h) : null,
                    rank: latestSnapshot ? latestSnapshot.rank : null,
                    scraped_at: latestSnapshot ? latestSnapshot.scrapedAt : null
                };
            }),
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error searching crypto:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
exports.default = router;
//# sourceMappingURL=crypto.js.map