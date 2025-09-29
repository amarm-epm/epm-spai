const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import error handlers and database connection first
const { errorHandler, notFound } = require('./middleware/errorHandler.ts');
const { connectDatabase } = require('./database/connection.ts');

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  }
});

const PORT = process.env.PORT || 3001;

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000'), // increased for development
  message: {
    success: false,
    error: {
      message: 'Too many requests from this IP, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED'
    },
    timestamp: new Date().toISOString()
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Initialize database connection and setup routes
async function initializeServer() {
  try {
    console.log('Initializing database connection...');
    await connectDatabase();
    console.log('Database connected successfully');

    // Import routes after database is connected
    const foldersRouter = require('./routes/folders.ts').default;
    const promptsRouter = require('./routes/prompts.ts').default;
    const searchRouter = require('./routes/search.ts').default;
    const tagsRouter = require('./routes/tags.ts').default;
    const usersRouter = require('./routes/users.ts').default;
    const authRouter = require('./routes/auth.ts').default;

    // Setup API routes

    app.use('/api/auth', authRouter);
    app.use('/api/users', usersRouter);
    app.use('/api/folders', foldersRouter);
    app.use('/api/prompts', promptsRouter);
    app.use('/api/tags', tagsRouter);
    app.use('/api/search', searchRouter);

    // Setup 404 handlers after routes are registered
    app.use('/api/*', notFound);

    console.log('Routes initialized successfully');
  } catch (error) {
    console.error('Failed to connect to database:', error);
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('Continuing in development mode without database...');
    }
  }
}

// Middleware
app.use(limiter);
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
}));
app.use(compression());
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging in development
if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// Health check endpoint
app.get('/health', async (_req, res) => {
  try {
    // You could add database health check here
    res.status(200).json({
      success: true,
      data: {
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        environment: process.env.NODE_ENV || 'development',
        version: process.env.npm_package_version || '1.0.0',
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      error: {
        message: 'Service temporarily unavailable',
      },
      timestamp: new Date().toISOString(),
    });
  }
});

// API Routes are now set up in initializeServer() after database connection

// API version info
app.get('/api', (req, res) => {
  res.json({
    success: true,
    data: {
      name: 'AI Prompt Management Library API',
      version: '1.0.0',
      description: 'RESTful API for managing AI prompts, folders, and tags',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        folders: '/api/folders',
        prompts: '/api/prompts',
        tags: '/api/tags',
        search: '/api/search',
        health: '/health',
      },
      documentation: process.env.NODE_ENV === 'development' ? 'Available in docs/' : undefined,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
});

// 404 handler for API routes (now setup in initializeServer after routes are loaded)

// General 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Not found - ${req.originalUrl}`,
      code: 'NOT_FOUND'
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  });
});

// Error handler
app.use(errorHandler);

// WebSocket handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join-prompt', (promptId) => {
    if (promptId && typeof promptId === 'string') {
      socket.join(`prompt-${promptId}`);
      console.log(`Client ${socket.id} joined prompt ${promptId}`);
    }
  });

  socket.on('leave-prompt', (promptId) => {
    if (promptId && typeof promptId === 'string') {
      socket.leave(`prompt-${promptId}`);
      console.log(`Client ${socket.id} left prompt ${promptId}`);
    }
  });

  socket.on('prompt-update', (data) => {
    if (data && data.promptId) {
      socket.to(`prompt-${data.promptId}`).emit('prompt-updated', {
        promptId: data.promptId,
        changes: data.changes,
        userId: data.userId,
        timestamp: new Date().toISOString(),
      });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

// Start server
async function startServer() {
  await initializeServer();

  server.listen(PORT, () => {
    console.log(`
🚀 AI Prompt Management Library API Server
   Port: ${PORT}
   Environment: ${process.env.NODE_ENV || 'development'}
   URL: http://localhost:${PORT}
   API: http://localhost:${PORT}/api
   Health: http://localhost:${PORT}/health

📚 Available Endpoints:
   • GET  /api/folders/tree - Get folder hierarchy
   • GET  /api/prompts - List prompts with filtering
   • GET  /api/search?q=query - Search prompts
   • GET  /health - Health check
    `);
  });
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

startServer().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

module.exports = { io };