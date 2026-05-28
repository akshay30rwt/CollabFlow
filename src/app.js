require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const { requestLogger } = require('./middleware/requestLogger');
const { errorHandler } = require('./middleware/errorHandler');
const { sendError } = require('./utils/response');
const { HTTP_STATUS } = require('./constants');

// Route imports
const authRoutes = require('./routes/auth.routes');
const boardRoutes = require('./routes/board.routes');
const listRoutes = require('./routes/list.routes');
const taskRoutes = require('./routes/task.routes');
const activityRoutes = require('./routes/activity.routes');

const app = express();

// Security Middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Rate Limiting
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
});
app.use('/api/', limiter);

// Body Parsing
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// Request Logging 
app.use(requestLogger);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'CollabFlow API is running ' });
});

// API Routes 
app.use('/api/auth', authRoutes);
app.use('/api/boards', boardRoutes);

// Nested routes under /api/boards/:boardId
app.use('/api/boards/:boardId/lists', listRoutes);
app.use('/api/boards/:boardId/tasks', taskRoutes);
app.use('/api/boards/:boardId/activity', activityRoutes);

// 404 Handler 
app.use((req, res) => {
  sendError(res, HTTP_STATUS.NOT_FOUND, `Route ${req.originalUrl} not found.`);
});

// Global Error Handler 
app.use(errorHandler);

module.exports = app;
