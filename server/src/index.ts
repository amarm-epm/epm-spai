import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import morgan from 'morgan';

import { errorHandler, notFound } from './middleware/errorHandler';
import { logger } from './config/logger';
import { connectDatabase } from './database/connection';
import { connectRedis } from './config/redis';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import folderRoutes from './routes/folders';
import promptRoutes from './routes/prompts-simple';
import tagRoutes from './routes/tags';
import searchRoutes from './routes/search';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  }
});

const PORT = process.env.PORT || 3001;

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(limiter);
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true
}));
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0'
    }
  });
});

// Simple prompt storage for MVP
let prompts: any[] = [
  {
    id: '1',
    title: 'Welcome Prompt',
    content: 'Hello {{name}}, welcome to the AI Prompt Management Library!',
    description: 'A friendly welcome message',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
];

// Prompts CRUD endpoints (inline for MVP)
app.get('/api/prompts', (_req, res) => {
  res.json({
    success: true,
    data: prompts,
    meta: {
      timestamp: new Date().toISOString(),
      total: prompts.length,
    }
  });
});

app.get('/api/prompts/:id', (req, res) => {
  const prompt = prompts.find(p => p.id === req.params.id);
  if (!prompt) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    data: prompt,
    meta: { timestamp: new Date().toISOString() }
  });
});

app.post('/api/prompts', (req, res) => {
  const newPrompt = {
    id: (prompts.length + 1).toString(),
    title: req.body.title || 'Untitled Prompt',
    content: req.body.content || '',
    description: req.body.description || '',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  prompts.push(newPrompt);

  res.status(201).json({
    success: true,
    data: newPrompt,
    meta: { timestamp: new Date().toISOString() }
  });
});

app.put('/api/prompts/:id', (req, res) => {
  const index = prompts.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  prompts[index] = {
    ...prompts[index],
    title: req.body.title || prompts[index].title,
    content: req.body.content || prompts[index].content,
    description: req.body.description || prompts[index].description,
    updated_at: new Date().toISOString(),
  };

  res.json({
    success: true,
    data: prompts[index],
    meta: { timestamp: new Date().toISOString() }
  });
});

app.delete('/api/prompts/:id', (req, res) => {
  const index = prompts.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: 'Prompt not found', code: 'NOT_FOUND' },
      timestamp: new Date().toISOString()
    });
  }

  prompts.splice(index, 1);

  res.json({
    success: true,
    meta: { timestamp: new Date().toISOString() }
  });
});

// API routes (commented out for MVP - using inline routes instead)
// app.use('/api/auth', authRoutes);
// app.use('/api/users', userRoutes);
// app.use('/api/folders', folderRoutes);
// app.use('/api/prompts', promptRoutes);
// app.use('/api/tags', tagRoutes);
// app.use('/api/search', searchRoutes);

// WebSocket handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('join-prompt', (promptId: string) => {
    socket.join(`prompt-${promptId}`);
    logger.info(`Client ${socket.id} joined prompt ${promptId}`);
  });

  socket.on('leave-prompt', (promptId: string) => {
    socket.leave(`prompt-${promptId}`);
    logger.info(`Client ${socket.id} left prompt ${promptId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Process terminated');
    process.exit(0);
  });
});

async function startServer() {
  try {
    // Connect to database
    await connectDatabase();
    logger.info('Database connected successfully');

    // Connect to Redis
    await connectRedis();
    logger.info('Redis connected successfully');

    // Start server
    server.listen(PORT, () => {
      logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

export { io };