import { z } from 'zod';

export const createPostSchema = z.object({
  title: z.string().trim().min(1, 'Post title is required').max(200, 'Title cannot exceed 200 characters'),
  body: z.string().min(1, 'Post body content is required')
});

export const listPostsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

