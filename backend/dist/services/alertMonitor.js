"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AlertMonitor = void 0;
const prisma_1 = __importDefault(require("../database/prisma"));
class AlertMonitor {
    constructor(wsServer) {
        this.wsServer = wsServer;
    }
    async checkAlerts() {
        try {
            const alerts = await this.getActiveAlerts();
            for (const alert of alerts) {
                const shouldTrigger = await this.shouldTriggerAlert(alert);
                if (shouldTrigger) {
                    await this.triggerAlert(alert);
                }
            }
        }
        catch (error) {
            console.error('Error checking alerts:', error);
        }
    }
    async getActiveAlerts() {
        const alerts = await prisma_1.default.alert.findMany({
            where: {
                isActive: true,
                triggeredAt: null
            },
            include: {
                crypto: {
                    include: {
                        snapshots: {
                            orderBy: { scrapedAt: 'desc' },
                            take: 1
                        }
                    }
                }
            }
        });
        return alerts.map((alert) => {
            const latestSnapshot = alert.crypto.snapshots[0];
            return {
                ...alert,
                symbol: alert.crypto.symbol,
                name: alert.crypto.name,
                current_price: latestSnapshot ? Number(latestSnapshot.price) : 0,
                current_change: latestSnapshot ? Number(latestSnapshot.change24h) : 0
            };
        });
    }
    async shouldTriggerAlert(alert) {
        const { conditionType, thresholdValue, current_price, current_change } = alert;
        switch (conditionType) {
            case 'price_above':
                return current_price > Number(thresholdValue);
            case 'price_below':
                return current_price < Number(thresholdValue);
            case 'change_above':
                return current_change > Number(thresholdValue);
            case 'change_below':
                return current_change < Number(thresholdValue);
            default:
                return false;
        }
    }
    async triggerAlert(alert) {
        try {
            await prisma_1.default.alert.update({
                where: { id: alert.id },
                data: { triggeredAt: new Date() }
            });
            const alertMessage = {
                type: 'alert_triggered',
                data: {
                    alert_id: alert.id,
                    crypto_symbol: alert.symbol,
                    crypto_name: alert.name,
                    condition_type: alert.conditionType,
                    threshold_value: Number(alert.thresholdValue),
                    current_price: alert.current_price,
                    current_change: alert.current_change,
                    message: this.generateAlertMessage(alert)
                },
                timestamp: new Date()
            };
            this.wsServer.broadcastToUser(alert.userId, alertMessage);
        }
        catch (error) {
            console.error('Error triggering alert:', error);
        }
    }
    generateAlertMessage(alert) {
        const { symbol, conditionType, thresholdValue, current_price, current_change } = alert;
        switch (conditionType) {
            case 'price_above':
                return `${symbol} price (${current_price}) is above your alert threshold of ${Number(thresholdValue)}`;
            case 'price_below':
                return `${symbol} price (${current_price}) is below your alert threshold of ${Number(thresholdValue)}`;
            case 'change_above':
                return `${symbol} 24h change (${current_change}%) is above your alert threshold of ${Number(thresholdValue)}%`;
            case 'change_below':
                return `${symbol} 24h change (${current_change}%) is below your alert threshold of ${Number(thresholdValue)}%`;
            default:
                return `Alert triggered for ${symbol}`;
        }
    }
}
exports.AlertMonitor = AlertMonitor;
//# sourceMappingURL=alertMonitor.js.map