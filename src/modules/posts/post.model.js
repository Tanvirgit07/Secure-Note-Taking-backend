import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },
    body: {
      type: String,
      required: [true, 'Post body content is required']
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author ID is required']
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
 * Compound Index: { authorId: 1, createdAt: -1 }
 * Query: Aggregation 2 ($lookup foreignField match) and user post queries.
 * e.g., db.users.aggregate([
 *   { $match: { _id: ObjectId(...) } },
 *   { $lookup: { from: "posts", localField: "_id", foreignField: "authorId", as: "posts" } }
 * ])
 * Reason: Accelerates the join operation by indexing foreignField `authorId`,
 * allowing MongoDB's query planner to use an index scan on the posts collection during the $lookup.
 */
postSchema.index({ authorId: 1, createdAt: -1 });

export const Post = mongoose.model('Post', postSchema);

