import { Router } from 'express';
import prisma from '../database/prisma';
import { validateParams } from '../utils/validation';
import { cryptoParamsSchema } from '../utils/validation';
import { ApiResponse, CryptoListResponse, CryptoSearchResponse, CryptoHistoryResponse } from '../types';
import { validatePagination, type PaginationParams, type CryptoSnapshotWithCrypto } from '../utils/schemas';

const router = Router();

router.get('/latest', async (req, res) => {
  try {
    // Validate pagination parameters
    const { error, value } = validatePagination(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        error: error.details[0].message,
        timestamp: new Date()
      });
    }

    const { page, limit } = value;
    const skip = (page - 1) * limit;

    const latestScrapedAt = await prisma.cryptoSnapshot.findFirst({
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

    const cryptos = await prisma.cryptoSnapshot.findMany({
      where: { scrapedAt: latestScrapedAt.scrapedAt },
      include: { crypto: true },
      orderBy: { rank: 'asc' },
      skip: skip,
      take: limit
    });

    console.log(`Fetched ${cryptos.length} cryptos for page ${page}`);

    // Get total count for pagination
    const total = await prisma.cryptoSnapshot.count({
      where: { scrapedAt: latestScrapedAt.scrapedAt }
    });
    
    console.log(`Total cryptos available: ${total}`);

    const totalPages = Math.ceil(total / limit);

    const response: ApiResponse<CryptoListResponse> = {
      success: true,
      data: {
        cryptos: cryptos.map((snapshot: any) => ({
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
  } catch (error) {
    console.error('Error fetching latest cryptos:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

router.get('/history/:crypto_id', validateParams(cryptoParamsSchema), async (req, res) => {
  try {
    const { crypto_id } = req.params;
    
    // Validate pagination parameters
    const { error, value } = validatePagination(req.query);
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

    const whereConditions: any = { cryptoId: crypto_id };
    
    if (start_date) {
      whereConditions.scrapedAt = { ...whereConditions.scrapedAt, gte: new Date(start_date.toString()) };
    }
    
    if (end_date) {
      whereConditions.scrapedAt = { ...whereConditions.scrapedAt, lte: new Date(end_date.toString()) };
    }

    const [snapshots, total] = await Promise.all([
      prisma.cryptoSnapshot.findMany({
        where: whereConditions,
        include: { crypto: true },
        orderBy: { scrapedAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.cryptoSnapshot.count({
        where: whereConditions
      })
    ]);

    const totalPages = Math.ceil(total / limit);

    const response: ApiResponse<CryptoHistoryResponse> = {
      success: true,
      data: {
        history: snapshots.map((snapshot: any) => ({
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
  } catch (error) {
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

    const cryptos = await prisma.cryptoCurrency.findMany({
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

    const response: ApiResponse<CryptoSearchResponse[]> = {
      success: true,
      data: cryptos.map((crypto: any) => {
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
  } catch (error) {
    console.error('Error searching crypto:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

export default router; 