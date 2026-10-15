import { NoteService } from './note.service.js';
import { ApiResponse } from '../../common/utils/api-response.js';

export class NoteController {
  static async getNotes(req, res, next) {
    try {
      const { page, limit, all } = req.query;
      const { notes, total, page: curPage, limit: curLimit } = await NoteService.getNotes({
        user: req.user,
        page,
        limit,
        all
      });

      return ApiResponse.paginate(res, {
        message: 'Notes retrieved successfully',
        data: notes,
        page: curPage,
        limit: curLimit,
        total
      });
    } catch (error) {
      next(error);
    }
  }

  static async createNote(req, res, next) {
    try {
      const { title, content } = req.body;
      const note = await NoteService.createNote({
        title,
        content,
        userId: req.user.id
      });

      return ApiResponse.success(res, {
        statusCode: 201,
        message: 'Note created successfully',
        data: note
      });
    } catch (error) {
      next(error);
    }
  }

  static async getNoteById(req, res, next) {
    try {
      const { id } = req.params;
      const note = await NoteService.getNoteById(id, req.user);
      return ApiResponse.success(res, {
        message: 'Note retrieved successfully',
        data: note
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateNote(req, res, next) {
    try {
      const { id } = req.params;
      const note = await NoteService.updateNote(id, req.user, req.body);
      return ApiResponse.success(res, {
        message: 'Note updated successfully',
        data: note
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteNote(req, res, next) {
    try {
      const { id } = req.params;
      const result = await NoteService.deleteNote(id, req.user);
      return ApiResponse.success(res, {
        message: 'Note deleted successfully',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

