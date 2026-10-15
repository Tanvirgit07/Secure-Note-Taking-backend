import { Router } from 'express';
import { PostController } from './post.controller.js';
import { authMiddleware } from '../../common/middlewares/auth.middleware.js';
import { validate } from '../../common/middlewares/validate.middleware.js';
import { createPostSchema, listPostsQuerySchema } from './post.validation.js';

const router = Router();

// Public routes
router.get('/', validate(listPostsQuerySchema, 'query'), PostController.getPublicPosts);
router.get('/:id', PostController.getPostById);

// Protected routes (Logged in user can create posts)
router.post('/', authMiddleware, validate(createPostSchema), PostController.createPost);

export const postRoutes = router;

