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
// Get current user's alerts
router.get('/', auth_1.authenticateToken, async (req, res) => {
    try {
        const alerts = await prisma_1.default.alert.findMany({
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
            orderBy: { createdAt: 'desc' }
        });
        const response = {
            success: true,
            data: alerts.map((alert) => {
                const latestSnapshot = alert.crypto.snapshots[0];
                return {
                    id: alert.id,
                    condition_type: alert.conditionType,
                    threshold_value: Number(alert.thresholdValue),
                    is_active: alert.isActive,
                    created_at: alert.createdAt,
                    triggered_at: alert.triggeredAt,
                    crypto_id: alert.crypto.id,
                    crypto_name: alert.crypto.name,
                    crypto_symbol: alert.crypto.symbol,
                    current_price: latestSnapshot ? Number(latestSnapshot.price) : null,
                    current_change: latestSnapshot ? Number(latestSnapshot.change24h) : null
                };
            }),
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Create new alert for current user
router.post('/', auth_1.authenticateToken, async (req, res) => {
    try {
        // Validate request body using Joi
        const { error, value } = (0, schemas_1.validateAlertRequest)(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                error: error.details[0].message,
                timestamp: new Date()
            });
        }
        const { crypto_id, condition_type, threshold_value } = value;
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
        const alert = await prisma_1.default.alert.create({
            data: {
                userId: req.user.id,
                cryptoId: crypto_id,
                conditionType: condition_type,
                thresholdValue: threshold_value
            }
        });
        const response = {
            success: true,
            data: {
                id: alert.id,
                user_id: alert.userId,
                crypto_id: alert.cryptoId,
                condition_type: alert.conditionType,
                threshold_value: Number(alert.thresholdValue),
                is_active: alert.isActive,
                created_at: alert.createdAt
            },
            timestamp: new Date()
        };
        res.status(201).json(response);
    }
    catch (error) {
        console.error('Error creating alert:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Toggle alert status (activate/deactivate)
router.patch('/:id/toggle', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        // Check if alert exists and belongs to current user
        const existingAlert = await prisma_1.default.alert.findFirst({
            where: {
                id,
                userId: req.user.id
            }
        });
        if (!existingAlert) {
            return res.status(404).json({
                success: false,
                error: 'Alert not found',
                timestamp: new Date()
            });
        }
        const updatedAlert = await prisma_1.default.alert.update({
            where: { id },
            data: { isActive: !existingAlert.isActive }
        });
        const response = {
            success: true,
            data: {
                id: updatedAlert.id,
                is_active: updatedAlert.isActive,
                message: updatedAlert.isActive ? 'Alert activated' : 'Alert deactivated'
            },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error toggling alert:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Delete alert
router.delete('/:id', auth_1.authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        // Check if alert exists and belongs to current user
        const existingAlert = await prisma_1.default.alert.findFirst({
            where: {
                id,
                userId: req.user.id
            }
        });
        if (!existingAlert) {
            return res.status(404).json({
                success: false,
                error: 'Alert not found',
                timestamp: new Date()
            });
        }
        await prisma_1.default.alert.delete({
            where: { id }
        });
        const response = {
            success: true,
            data: { message: 'Alert deleted successfully' },
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error deleting alert:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
// Legacy endpoint - Get alerts by user_id (for backward compatibility)
router.get('/:user_id', async (req, res) => {
    try {
        const { user_id } = req.params;
        const alerts = await prisma_1.default.alert.findMany({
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
            orderBy: { createdAt: 'desc' }
        });
        const response = {
            success: true,
            data: alerts.map((alert) => {
                const latestSnapshot = alert.crypto.snapshots[0];
                return {
                    id: alert.id,
                    condition_type: alert.conditionType,
                    threshold_value: Number(alert.thresholdValue),
                    is_active: alert.isActive,
                    created_at: alert.createdAt,
                    triggered_at: alert.triggeredAt,
                    crypto_id: alert.crypto.id,
                    crypto_name: alert.crypto.name,
                    crypto_symbol: alert.crypto.symbol,
                    current_price: latestSnapshot ? Number(latestSnapshot.price) : null,
                    current_change: latestSnapshot ? Number(latestSnapshot.change24h) : null
                };
            }),
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error fetching alerts:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
exports.default = router;
//# sourceMappingURL=alerts.js.map