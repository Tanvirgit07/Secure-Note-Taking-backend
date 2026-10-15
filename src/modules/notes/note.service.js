import mongoose from 'mongoose';
import { Note } from './note.model.js';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../common/utils/api-error.js';
import { ROLES } from '../../common/constants/roles.js';

export class NoteService {
  /**
   * List notes with pagination and role-based filtering.
   * - If user is regular user: filters by { userId } and sorts by { createdAt: -1 }
   *   (Fully utilizes compound index { userId: 1, createdAt: -1 })
   * - If user is admin and query param all=true: returns all notes sorted by { createdAt: -1 }
   *   (Fully utilizes single index { createdAt: -1 })
   */
  static async getNotes({ user, page = 1, limit = 10, all = false }) {
    const skip = (page - 1) * limit;
    const isAdmin = user.role === ROLES.ADMIN;

    const filter = {};
    if (!isAdmin || !all) {
      filter.userId = new mongoose.Types.ObjectId(user.id);
    }

    // Execute query and total count in parallel
    const [notes, total] = await Promise.all([
      Note.find(filter)
        .populate('userId', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Note.countDocuments(filter)
    ]);

    return { notes, total, page, limit };
  }

  /**
   * Create a new note
   */
  static async createNote({ title, content, userId }) {
    const note = await Note.create({
      title,
      content,
      userId
    });

    return Note.findById(note._id).populate('userId', 'name email');
  }

  /**
   * Get a single note by ID (owner or admin)
   */
  static async getNoteById(noteId, user) {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new BadRequestError('Invalid note ID');
    }

    const note = await Note.findById(noteId).populate('userId', 'name email');
    if (!note) {
      throw new NotFoundError('Note not found');
    }

    // Verify ownership or admin privilege
    if (user.role !== ROLES.ADMIN && note.userId._id.toString() !== user.id) {
      throw new ForbiddenError('You do not have permission to view this note');
    }

    return note;
  }

  /**
   * Update note (owner only, or admin)
   */
  static async updateNote(noteId, user, updateData) {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new BadRequestError('Invalid note ID');
    }

    const note = await Note.findById(noteId);
    if (!note) {
      throw new NotFoundError('Note not found');
    }

    if (user.role !== ROLES.ADMIN && note.userId.toString() !== user.id) {
      throw new ForbiddenError('You can only update your own notes');
    }

    if (updateData.title !== undefined) note.title = updateData.title;
    if (updateData.content !== undefined) note.content = updateData.content;

    await note.save();
    return Note.findById(note._id).populate('userId', 'name email');
  }

  /**
   * Delete note (owner or admin)
   */
  static async deleteNote(noteId, user) {
    if (!mongoose.Types.ObjectId.isValid(noteId)) {
      throw new BadRequestError('Invalid note ID');
    }

    const note = await Note.findById(noteId);
    if (!note) {
      throw new NotFoundError('Note not found');
    }

    if (user.role !== ROLES.ADMIN && note.userId.toString() !== user.id) {
      throw new ForbiddenError('You can only delete your own notes');
    }

    await Note.findByIdAndDelete(noteId);
    return { id: noteId };
  }
}

