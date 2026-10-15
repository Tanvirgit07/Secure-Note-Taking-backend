import { AdminService } from './admin.service.js';
import { ApiResponse } from '../../common/utils/api-response.js';

export class AdminController {
  static async getUsers(req, res, next) {
    try {
      const { page, limit } = req.query;
      const { users, total, page: curPage, limit: curLimit } = await AdminService.getUsers({
        page,
        limit
      });

      return ApiResponse.paginate(res, {
        message: 'Admin user list retrieved successfully',
        data: users,
        page: curPage,
        limit: curLimit,
        total
      });
    } catch (error) {
      next(error);
    }
  }

  static async createUser(req, res, next) {
    try {
      const user = await AdminService.createUser(req.body);
      return ApiResponse.success(res, {
        statusCode: 201,
        message: 'User created by admin successfully',
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateUser(req, res, next) {
    try {
      const { id } = req.params;
      const user = await AdminService.updateUser(id, req.body);
      return ApiResponse.success(res, {
        message: 'User updated successfully',
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteUser(req, res, next) {
    try {
      const { id } = req.params;
      const result = await AdminService.deleteUser(id);
      return ApiResponse.success(res, {
        message: 'User deleted successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

