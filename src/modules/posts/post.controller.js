import { PostService } from './post.service.js';
import { ApiResponse } from '../../common/utils/api-response.js';

export class PostController {
  static async getPublicPosts(req, res, next) {
    try {
      const { page, limit } = req.query;
      const { posts, total, page: curPage, limit: curLimit } = await PostService.getPublicPosts({
        page,
        limit
      });

      return ApiResponse.paginate(res, {
        message: 'Public posts retrieved successfully',
        data: posts,
        page: curPage,
        limit: curLimit,
        total
      });
    } catch (error) {
      next(error);
    }
  }

  static async createPost(req, res, next) {
    try {
      const { title, body } = req.body;
      const post = await PostService.createPost({
        title,
        body,
        authorId: req.user.id
      });

      return ApiResponse.success(res, {
        statusCode: 201,
        message: 'Post created successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPostById(req, res, next) {
    try {
      const { id } = req.params;
      const post = await PostService.getPostById(id);
      return ApiResponse.success(res, {
        message: 'Post retrieved successfully',
        data: post
      });
    } catch (error) {
      next(error);
    }
  }
}

