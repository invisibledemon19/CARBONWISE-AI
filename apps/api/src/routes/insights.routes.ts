import { Router } from 'express';
import { AIService } from '../services/ai.service.js';
import { EmissionService } from '../services/emission.service.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { cache } from '../cache/cache.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Apply auth to all AI routes
router.use(authenticate);

// Get latest insights (cards + weekly challenge)
router.get(
  '/latest',
  asyncHandler(async (req: any, res: any) => {
    const result = await AIService.generateWeeklyInsights(req.user.id, false);
    res.status(200).json(result);
  })
);

// Manually trigger insight regeneration (rate-limited to once per 24 hours)
router.post(
  '/refresh',
  asyncHandler(async (req: any, res: any) => {
    const rateLimitKey = `user:${req.user.id}:insights:refresh_cooldown`;
    const cooldown = await cache.get(rateLimitKey);

    if (cooldown) {
      throw new AppError('Insights can only be refreshed once every 24 hours.', 429, 'RATE_LIMIT_EXCEEDED');
    }

    const result = await AIService.generateWeeklyInsights(req.user.id, true);
    
    // Set 24 hour cooldown (24 * 3600 seconds)
    await cache.set(rateLimitKey, 'active', 24 * 3600);
    
    res.status(200).json(result);
  })
);

// SSE Chat endpoint
router.post(
  '/chat',
  asyncHandler(async (req: any, res: any) => {
    const { message, history } = req.body;
    if (!message) {
      throw new AppError('Message is required', 400, 'BAD_REQUEST');
    }

    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders(); // Establish stream connection

    // Gather user context for personalized chatbot responses
    const stats = await EmissionService.getDashboardSummary(req.user.id);
    
    // Find primary emissions category
    const byCategory = stats.totals.byCategory;
    const sorted = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const primary = sorted[0] ? `${sorted[0][0]} (${sorted[0][1].toFixed(1)} kg)` : 'None';

    const userContext = {
      totalCO2: stats.totals.totalCO2Kg,
      primaryEmissions: primary,
    };

    // Keep-alive interval to prevent client timeouts
    const keepAlive = setInterval(() => {
      res.write(': keep-alive\n\n');
    }, 15000);

    // Call AIService and stream response chunks
    await AIService.streamChatResponse(
      message,
      history || [],
      userContext,
      (chunk: string) => {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      },
      () => {
        clearInterval(keepAlive);
        res.write('data: [DONE]\n\n');
        res.end();
      }
    );

    // Close handler if connection drops prematurely
    req.on('close', () => {
      clearInterval(keepAlive);
      res.end();
    });
  })
);

export default router;
