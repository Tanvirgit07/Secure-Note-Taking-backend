import express from 'express';
import cors from 'cors';
import { authRoutes } from './modules/auth/auth.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import { noteRoutes } from './modules/notes/note.routes.js';
import { postRoutes } from './modules/posts/post.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { errorHandler } from './common/middlewares/error.middleware.js';
import { NotFoundError } from './common/utils/api-error.js';

export const createApp = () => {
  const app = express();

  // Global Middlewares
  app.use(
    cors({
      origin: '*', // Adjust for production or specific frontend URL
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json());

  // Simple clean logger
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`[${req.method}] ${req.originalUrl} -> ${res.statusCode} (${duration}ms)`);
    });
    next();
  });

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  // Mount Domain Modules (Modular Monolithic Architecture)
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/notes', noteRoutes);
  app.use('/api/v1/posts', postRoutes);
  app.use('/api/v1/admin', adminRoutes);

  // 404 Handler for undefined routes
  app.use((req, res, next) => {
    next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
  });

  // Centralized Error Handling Middleware
  app.use(errorHandler);

  return app;
};

