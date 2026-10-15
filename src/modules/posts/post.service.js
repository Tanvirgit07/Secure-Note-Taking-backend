import { Post } from './post.model.js';
import { NotFoundError, BadRequestError } from '../../common/utils/api-error.js';
import mongoose from 'mongoose';

export class PostService {
  /**
   * List public posts with pagination
   */
  static async getPublicPosts({ page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;

    const [posts, total] = await Promise.all([
      Post.find()
        .populate('authorId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments()
    ]);

    return { posts, total, page, limit };
  }

  /**
   * Create a new post
   */
  static async createPost({ title, body, authorId }) {
    const post = await Post.create({
      title,
      body,
      authorId
    });

    return Post.findById(post._id).populate('authorId', 'name email');
  }

  /**
   * Get single post by ID
   */
  static async getPostById(postId) {
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      throw new BadRequestError('Invalid post ID');
    }

    const post = await Post.findById(postId).populate('authorId', 'name email interests');
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    return post;
  }
}

