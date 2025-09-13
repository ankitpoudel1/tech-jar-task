import prisma from '../database/prisma';
import { WebSocketServer } from '../websocket/server';
import { Alert, WebSocketMessage, EnrichedAlert } from '../types';

export class AlertMonitor {
  private wsServer: WebSocketServer;

  constructor(wsServer: WebSocketServer) {
    this.wsServer = wsServer;
  }

  async checkAlerts(): Promise<void> {
    try {
      const alerts = await this.getActiveAlerts();
      
      for (const alert of alerts) {
        const shouldTrigger = await this.shouldTriggerAlert(alert);
        
        if (shouldTrigger) {
          await this.triggerAlert(alert);
        }
      }
    } catch (error) {
      console.error('Error checking alerts:', error);
    }
  }

  private async getActiveAlerts(): Promise<EnrichedAlert[]> {
    const alerts = await prisma.alert.findMany({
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

    return alerts.map((alert: any) => {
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

  private async shouldTriggerAlert(alert: EnrichedAlert): Promise<boolean> {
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

  private async triggerAlert(alert: EnrichedAlert): Promise<void> {
    try {
      await prisma.alert.update({
        where: { id: alert.id },
        data: { triggeredAt: new Date() }
      });

      const alertMessage: WebSocketMessage = {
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
    } catch (error) {
      console.error('Error triggering alert:', error);
    }
  }

  private generateAlertMessage(alert: EnrichedAlert): string {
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