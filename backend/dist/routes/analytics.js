"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_1 = require("../services/analytics");
const router = (0, express_1.Router)();
const analyticsService = new analytics_1.AnalyticsService();
router.get('/', async (req, res) => {
    try {
        const analytics = await analyticsService.getAnalytics();
        const response = {
            success: true,
            data: analytics,
            timestamp: new Date()
        };
        res.json(response);
    }
    catch (error) {
        console.error('Error fetching analytics:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error',
            timestamp: new Date()
        });
    }
});
exports.default = router;
//# sourceMappingURL=analytics.js.map