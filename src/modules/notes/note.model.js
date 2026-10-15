import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    content: {
      type: String,
      required: [true, 'Note content is required']
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author user ID is required']
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// ============================================================================
// STRICTLY JUSTIFIED DATABASE INDEXES
// ============================================================================

/**
 * 1. Compound Index: { userId: 1, createdAt: -1 }
 * Query: User personal notes listing with pagination and sorting.
 * e.g., db.notes.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit)
 * Reason: Follows the ESR (Equality, Sort, Range) rule. The index directly matches
 * equality on `userId` and orders by `createdAt` in descending order, avoiding in-memory sorting.
 */
noteSchema.index({ userId: 1, createdAt: -1 });

/**
 * 2. Single Index: { createdAt: -1 }
 * Query: Admin global notes feed across all users with pagination.
 * e.g., db.notes.find().sort({ createdAt: -1 }).skip(skip).limit(limit)
 * Reason: Optimizes the admin query where no `userId` filter is applied, allowing
 * MongoDB to retrieve documents in reverse-chronological order directly from index.
 */
noteSchema.index({ createdAt: -1 });

export const Note = mongoose.model('Note', noteSchema);

