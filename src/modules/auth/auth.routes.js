import { Router } from 'express';
import { AuthController } from './auth.controller.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import { registerSchema, loginSchema, refreshTokenSchema } from './auth.validation.js';
import { authMiddleware } from '../../common/middlewares/auth.middleware.js';

const router = Router();

// POST /api/auth/register
router.post('/register', validate(registerSchema), AuthController.register);

// POST /api/auth/login
router.post('/login', validate(loginSchema), AuthController.login);

// POST /api/auth/refresh (Exchange valid refresh token for a new access token)
router.post('/refresh', validate(refreshTokenSchema), AuthController.refresh);

// GET /api/auth/me (Protected)
router.get('/me', authMiddleware, AuthController.getMe);

export const authRoutes = router;

