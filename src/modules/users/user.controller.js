import { UserService } from './user.service.js';
import { ApiResponse } from '../../common/utils/api-response.js';

export class UserController {
  /**
   * Aggregation 1: GET /api/users/grouped-by-interests
   */
  static async getGroupedByInterests(req, res, next) {
    try {
      const data = await UserService.getGroupedByInterests();
      return ApiResponse.success(res, {
        message: 'Users successfully grouped by interests (Aggregation 1)',
        data
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Aggregation 2: GET /api/users/:userId/posts
   */
  static async getUserWithPosts(req, res, next) {
    try {
      const { userId } = req.params;
      const data = await UserService.getUserWithPosts(userId);
      return ApiResponse.success(res, {
        message: "User and author posts retrieved via single $lookup pipeline (Aggregation 2)",
        data
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/users - public author list
   */
  static async getPublicUsers(req, res, next) {
    try {
      const data = await UserService.getPublicUsers();
      return ApiResponse.success(res, {
        message: 'Users retrieved',
        data
      });
    } catch (error) {
      next(error);
    }
  }
}

