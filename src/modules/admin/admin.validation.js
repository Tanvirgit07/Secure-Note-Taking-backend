import { z } from 'zod';
import { ROLE_LIST } from '../../common/constants/roles.js';

export const adminCreateUserSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  role: z.enum(ROLE_LIST).default('user'),
  interests: z
    .union([
      z.array(z.string().trim().min(1)),
      z.string().transform((val) =>
        val
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    ])
    .optional()
    .default([])
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  password: z.string().min(6).optional(),
  role: z.enum(ROLE_LIST).optional(),
  interests: z
    .union([
      z.array(z.string().trim().min(1)),
      z.string().transform((val) =>
        val
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      )
    ])
    .optional()
});

export const adminListUsersQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

