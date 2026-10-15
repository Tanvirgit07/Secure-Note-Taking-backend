import { Router } from 'express';
import { UserController } from './user.controller.js';

const router = Router();

// Aggregation 1: Group users by interests ($unwind + $group)
router.get('/grouped-by-interests', UserController.getGroupedByInterests);

// Aggregation 2: Single aggregation pipeline with $lookup to fetch user's posts
router.get('/:userId/posts', UserController.getUserWithPosts);

// Public users list
router.get('/', UserController.getPublicUsers);

export const userRoutes = router;

