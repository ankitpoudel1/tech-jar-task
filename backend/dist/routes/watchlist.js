"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const prisma_1 = __importDefault(require("../database/prisma"));
const auth_1 = require("../middleware/auth");
const schemas_1 = require("../utils/schemas");
const router = (0, express_1.Router)();
// Validation schema for adding to watchlist
const addToWatchlistSchema = {
    crypto_id: 'string'
};
// Get current user's watchlist
router.get('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const watchlists = await prisma_1.default.watchlist.findMany({
            where: { userId: req.user.id },
            include: {
                crypto: {
                    include: {
                        snapshots: {
                            orderBy: { scrapedAt: 'desc' },
                            take: 1
                        }
                    }
                }
            },
            orderBy: { addedAt: 'desc' }
        });
        const response = {
            success: true,
            data: watchlists.map((watchlist) => {
                const latestSnapshot = watchlist.crypto.snapshots[0];
                return {
                    id: watchlist.id,
                    added_at: watchlist.addedAt,
                    crypto_id: watchlist.crypto.id,
                    name: watchlist.crypto.name,
                    symbol: watchlist.crypto.symbol,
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
        console.error('Error fetching watchlist:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Add crypto to current user's watchlist
router.post('/', auth_1.authenticateToken, async (req, res) => {
    try {
        // Validate request body using Joi
        const { error, value } = (0, schemas_1.validateWatchlistRequest)(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { crypto_id } = value;
        // Check if crypto exists
        const crypto = await prisma_1.default.cryptoCurrency.findUnique({
            where: { id: crypto_id }
        });
        if (!crypto) {
            return res.status(404).json({
                success: false,
                error: 'Cryptocurrency not found',
                timestamp: new Date()
            });
        }
        // Check if already in watchlist
        const existingWatchlist = await prisma_1.default.watchlist.findUnique({
            where: {
                userId_cryptoId: {
                    userId: req.user.id,
                    cryptoId: crypto_id
                }
            }
        });
        if (existingWatchlist) {
            return res.status(409).json({
                success: false,
                error: 'Crypto already in watchlist',
                timestamp: new Date()
            });
        }
        const watchlist = await prisma_1.default.watchlist.create({
            data: {
                userId: req.user.id,
                cryptoId: crypto_id
            }
        });
        const response = {
            success: true,
            data: {
                id: watchlist.id,
                user_id: watchlist.userId,
                crypto_id: watchlist.cryptoId,
                added_at: watchlist.addedAt
            },
            timestamp: new Date()
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Error adding to watchlist:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Remove crypto from current user's watchlist
router.delete('/:crypto_id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { crypto_id } = req.params;
        const deletedWatchlist = await prisma_1.default.watchlist.deleteMany({
            where: {
                userId: req.user.id,
                cryptoId: crypto_id
            }
        });
        if (deletedWatchlist.count === 0) {
            return res.status(404).json({
                success: false,
                error: 'Watchlist item not found',
                timestamp: new Date()
            });
        }
        const response = {
            success: true,
            data: { message: 'Removed from watchlist' },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error removing from watchlist:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Legacy endpoint - Get watchlist by user_id (for backward compatibility)
router.get('/:user_id', async (req, res) => {
    try {
        const { user_id } = req.params;
        const watchlists = await prisma_1.default.watchlist.findMany({
            where: { userId: user_id },
            include: {
                crypto: {
                    include: {
                        snapshots: {
                            orderBy: { scrapedAt: 'desc' },
                            take: 1
                        }
                    }
                }
            },
            orderBy: { addedAt: 'desc' }
        });
        const response = {
            success: true,
            data: watchlists.map((watchlist) => {
                const latestSnapshot = watchlist.crypto.snapshots[0];
                return {
                    id: watchlist.id,
                    added_at: watchlist.addedAt,
                    crypto_id: watchlist.crypto.id,
                    name: watchlist.crypto.name,
                    symbol: watchlist.crypto.symbol,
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
        console.error('Error fetching watchlist:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
exports.default = router;
//# sourceMappingURL=watchlist.js.map