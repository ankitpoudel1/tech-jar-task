import prisma from '../database/prisma';
import { Analytics } from '../types';

export class AnalyticsService {
  
  async getAnalytics(): Promise<Analytics> {
    try {
      const [
        average_24h_change,
        highest_volume_coin,
        market_dominance,
        momentum_coins,
        volatility_data
      ] = await Promise.all([
        this.getAverage24hChange(),
        this.getHighestVolumeCoin(),
        this.getMarketDominance(),
        this.getMomentumCoins(),
        this.getVolatilityData()
      ]);

      return {
        average_24h_change,
        highest_volume_coin,
        market_dominance,
        momentum_coins,
        volatility_data
      };
    } catch (error) {
      console.error('Error calculating analytics:', error);
      throw error;
    }
  }

  private async getLatestSnapshots() {
    const latestScrapedAt = await prisma.cryptoSnapshot.findFirst({
      select: { scrapedAt: true },
      orderBy: { scrapedAt: 'desc' }
    });

    if (!latestScrapedAt) return [];

    return await prisma.cryptoSnapshot.findMany({
      where: { 
        scrapedAt: latestScrapedAt.scrapedAt,
        rank: { lte: 200 }
      },
      include: { crypto: true },
      orderBy: { rank: 'asc' }
    });
  }

  private async getAverage24hChange(): Promise<number> {
    const snapshots = await this.getLatestSnapshots();
    if (snapshots.length === 0) return 0;

    const sum = snapshots.reduce((acc, snapshot) => acc + Number(snapshot.change24h), 0);
    return sum / snapshots.length;
  }

  private async getHighestVolumeCoin(): Promise<{ symbol: string; volume: number }> {
    const snapshots = await this.getLatestSnapshots();
    if (snapshots.length === 0) return { symbol: '', volume: 0 };

    const highest = snapshots.reduce((max, snapshot) => 
      Number(snapshot.volume24h) > Number(max.volume24h) ? snapshot : max
    );

    return {
      symbol: highest.crypto.symbol,
      volume: Number(highest.volume24h)
    };
  }

  private async getMarketDominance(): Promise<Array<{ symbol: string; dominance_percentage: number }>> {
    const snapshots = await this.getLatestSnapshots();
    if (snapshots.length === 0) return [];

    const totalMarketCap = snapshots.reduce((acc, snapshot) => acc + Number(snapshot.marketCap), 0);
    
    return snapshots
      .slice(0, 3)
      .map(snapshot => ({
        symbol: snapshot.crypto.symbol,
        dominance_percentage: (Number(snapshot.marketCap) / totalMarketCap) * 100
      }));
  }

  private async getMomentumCoins(): Promise<{ gainers: string[]; losers: string[] }> {
    try {
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

      const cryptoIds = await prisma.cryptoCurrency.findMany({
        select: { id: true, symbol: true }
      });

      const gainers: string[] = [];
      const losers: string[] = [];

      for (const crypto of cryptoIds) {
        const recentSnapshots = await prisma.cryptoSnapshot.findMany({
          where: {
            cryptoId: crypto.id,
            scrapedAt: { gte: fiveDaysAgo }
          },
          orderBy: { scrapedAt: 'desc' },
          take: 5
        });

        if (recentSnapshots.length === 5) {
          const allPositive = recentSnapshots.every(s => Number(s.change24h) > 0);
          const allNegative = recentSnapshots.every(s => Number(s.change24h) < 0);

          if (allPositive) gainers.push(crypto.symbol);
          if (allNegative) losers.push(crypto.symbol);
        }
      }

      return { gainers, losers };
    } catch (error) {
      console.error('Error calculating momentum:', error);
      return { gainers: [], losers: [] };
    }
  }

  private async getVolatilityData(): Promise<Array<{ symbol: string; volatility_score: number }>> {
    try {
      const oneHourAgo = new Date();
      oneHourAgo.setHours(oneHourAgo.getHours() - 1);

      const cryptoIds = await prisma.cryptoCurrency.findMany({
        select: { id: true, symbol: true }
      });

      const volatilityData: Array<{ symbol: string; volatility_score: number }> = [];

      for (const crypto of cryptoIds) {
        const recentSnapshots = await prisma.cryptoSnapshot.findMany({
          where: {
            cryptoId: crypto.id,
            scrapedAt: { gte: oneHourAgo }
          },
          orderBy: { scrapedAt: 'desc' }
        });

        if (recentSnapshots.length >= 2) {
          const prices = recentSnapshots.map(s => Number(s.price));
          const mean = prices.reduce((a, b) => a + b, 0) / prices.length;
          const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
          const stdDev = Math.sqrt(variance);
          const volatilityScore = (stdDev / mean) * 100;

          volatilityData.push({
            symbol: crypto.symbol,
            volatility_score: volatilityScore
          });
        }
      }

      return volatilityData
        .sort((a, b) => b.volatility_score - a.volatility_score)
        .slice(0, 20);
    } catch (error) {
      console.error('Error calculating volatility:', error);
      return [];
    }
  }
} 