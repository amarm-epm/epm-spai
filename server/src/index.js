const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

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
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API route stubs
app.get('/api/auth/*', (req, res) => {
  res.status(501).json({ success: false, message: 'Auth endpoints not implemented yet' });
});

app.get('/api/users/*', (req, res) => {
  res.status(501).json({ success: false, message: 'User endpoints not implemented yet' });
});

app.get('/api/folders/*', (req, res) => {
  res.status(501).json({ success: false, message: 'Folder endpoints not implemented yet' });
});

app.get('/api/prompts/*', (req, res) => {
  res.status(501).json({ success: false, message: 'Prompt endpoints not implemented yet' });
});

app.get('/api/tags/*', (req, res) => {
  res.status(501).json({ success: false, message: 'Tag endpoints not implemented yet' });
});

app.get('/api/search/*', (req, res) => {
  res.status(501).json({ success: false, message: 'Search endpoints not implemented yet' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Not found - ${req.originalUrl}`,
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  });
});

// Error handler
app.use((error, req, res, next) => {
  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';

  console.error({
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    statusCode,
    ip: req.ip,
  });

  res.status(statusCode).json({
    success: false,
    error: { message },
    timestamp: new Date().toISOString(),
    path: req.path,
  });
});

// WebSocket handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  socket.on('join-prompt', (promptId) => {
    socket.join(`prompt-${promptId}`);
    console.log(`Client ${socket.id} joined prompt ${promptId}`);
  });

  socket.on('leave-prompt', (promptId) => {
    socket.leave(`prompt-${promptId}`);
    console.log(`Client ${socket.id} left prompt ${promptId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

module.exports = { io };