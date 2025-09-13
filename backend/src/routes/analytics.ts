import { Router } from 'express';
import { AnalyticsService } from '../services/analytics';
import { ApiResponse, Analytics } from '../types';

const router = Router();
const analyticsService = new AnalyticsService();

router.get('/', async (req, res) => {
  try {
    const analytics = await analyticsService.getAnalytics();
    
    const response: ApiResponse<Analytics> = {
      success: true,
      data: analytics,
      timestamp: new Date()
    };

    res.json(response);
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      timestamp: new Date()
    });
  }
});

export default router; 