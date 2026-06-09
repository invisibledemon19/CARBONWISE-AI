import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import dotenv from 'dotenv';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/errorHandler.js';

// Routers
import authRouter from './routes/auth.routes.js';
import logsRouter from './routes/logs.routes.js';
import goalsRouter from './routes/goals.routes.js';
import insightsRouter from './routes/insights.routes.js';
import reportRouter from './routes/report.routes.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// 1. Security Headers via Helmet.js
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'", "https://api.anthropic.com"],
      },
    },
  })
);

// 2. Cross-Origin Resource Sharing (CORS)
const allowedOrigins = ['http://localhost:5173', 'http://localhost:3000'];
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

// 3. Body Parser
app.use(express.json());

// 4. Rate Limiting Middleware
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  limit: 300, // Limit each IP to 300 requests per window
  message: {
    type: 'https://carbonwise.app/errors/rate-limit-exceeded',
    title: 'Too Many Requests',
    status: 429,
    detail: 'Too many requests from this IP, please try again in a minute.',
    instance: '/api',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// Log incoming requests
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// 5. API Routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/logs', logsRouter);
app.use('/api/v1/goals', goalsRouter);
app.use('/api/v1/insights', insightsRouter);
app.use('/api/v1/report', reportRouter);

// Health check endpoint
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 6. Global Error Handler
app.use(errorHandler);

// Start server
const server = app.listen(PORT, () => {
  logger.info(`Server is running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

export default server;
