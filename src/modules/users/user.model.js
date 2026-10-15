import mongoose from 'mongoose';
import { ROLES, ROLE_LIST } from '../../common/constants/roles.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true
      // Note: Unique index defined explicitly via userSchema.index() below to avoid duplicate definitions
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false // Exclude password from query results by default for security
    },
    role: {
      type: String,
      enum: {
        values: ROLE_LIST,
        message: 'Role must be either user or admin'
      },
      default: ROLES.USER
    },
    interests: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true, // Automatically provides createdAt and updatedAt
    versionKey: false
  }
);

// ============================================================================
// STRICTLY JUSTIFIED DATABASE INDEXES
// (No unnecessary indexes created. Every index maps directly to a query/aggregation requirement)
// ============================================================================

/**
 * 1. Email Index (Unique)
 * Query: User lookup during authentication (login, token validation, duplicate check).
 * e.g., db.users.findOne({ email: "..." })
 * Reason: Ensures O(log N) lookup speed instead of a full collection scan (COLLSCAN),
 * and enforces email uniqueness at the database level.
 */
userSchema.index({ email: 1 }, { unique: true });

/**
 * 2. Interests Multikey Index
 * Query: Aggregation 1 - Users grouped by interests.
 * e.g., db.users.aggregate([{ $unwind: "$interests" }, { $group: ... }])
 * Reason: Creates an index on each array element so MongoDB can quickly filter,
 * unwind, and group users by specific interests using an index scan (IXSCAN).
 */
userSchema.index({ interests: 1 });

/**
 * 3. CreatedAt Index (Descending)
 * Query: Admin paginated user management list.
 * e.g., db.users.find().sort({ createdAt: -1 }).skip(skip).limit(limit)
 * Reason: Supports in-index reverse chronological sorting without requiring an in-memory sort stage.
 */
userSchema.index({ createdAt: -1 });

export const User = mongoose.model('User', userSchema);

