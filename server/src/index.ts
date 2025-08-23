import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';

import { prisma, testConnection } from './lib/prisma';
import { redis } from './lib/redis';
import { logger } from './lib/logger';
import { errorHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/auth';
import { customerRoutes } from './routes/customer';
import { vendorRoutes } from './routes/vendor';
import { adminRoutes } from './routes/admin';
import { paymentRoutes } from './routes/payments';
import { webhookRoutes } from './routes/webhooks';
import { setupSocketHandlers } from './socket/handlers';

const app = express();
const server = createServer(app);

// ✅ make sure origin matches your Vite dev server (8081)
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:8081';

const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  },
});

// Security + CORS
app.use(helmet());
app.use(cors({ 
  origin: CORS_ORIGIN, 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting on /api
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
});
app.use('/api', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// ✅ API Routes (mounted under /api/*)
app.use('/api/auth', authRoutes);
app.use('/api/customer', customerRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/webhooks', webhookRoutes);

// Socket.io setup
setupSocketHandlers(io);

// Error handling
app.use(errorHandler);

const PORT = process.env.PORT || 3001;

async function startServer() {
  try {
    // Test database connection first
    const dbConnected = await testConnection();
    if (!dbConnected) {
      logger.error('Failed to connect to database. Starting server anyway...');
    }

    // Try Redis connection (optional for development)
    try {
      await redis.ping();
      logger.info('Redis connected successfully');
    } catch (redisError) {
      logger.warn('Redis connection failed, continuing without Redis:', redisError);
    }

    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`CORS origin: ${CORS_ORIGIN}`);
      logger.info(`Database status: ${dbConnected ? 'Connected' : 'Failed'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  try {
    await prisma.$disconnect();
    await redis.disconnect();
  } catch (error) {
    logger.error('Error during shutdown:', error);
  }
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  try {
    await prisma.$disconnect();
    await redis.disconnect();
  } catch (error) {
    logger.error('Error during shutdown:', error);
  }
  process.exit(0);
});

startServer();
