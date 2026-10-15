import { Router } from 'express';
import { AdminController } from './admin.controller.js';
import { authMiddleware } from '../../common/middlewares/auth.middleware.js';
import { requireRoles } from '../../common/middlewares/role.middleware.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import { ROLES } from '../../common/constants/roles.js';
import {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  adminListUsersQuerySchema
} from './admin.validation.js';

const router = Router();

// Protect ALL admin routes: must be logged in AND have ADMIN role
router.use(authMiddleware);
router.use(requireRoles(ROLES.ADMIN));

// GET /api/admin/users?page=1&limit=10
router.get('/users', validate(adminListUsersQuerySchema, 'query'), AdminController.getUsers);

// POST /api/admin/users
router.post('/users', validate(adminCreateUserSchema), AdminController.createUser);

// PUT /api/admin/users/:id
router.put('/users/:id', validate(adminUpdateUserSchema), AdminController.updateUser);

// DELETE /api/admin/users/:id
router.delete('/users/:id', AdminController.deleteUser);

export const adminRoutes = router;

