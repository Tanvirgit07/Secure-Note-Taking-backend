import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../users/user.model.js';
import { Note } from '../notes/note.model.js';
import { Post } from '../posts/post.model.js';
import { ConflictError, NotFoundError, BadRequestError } from '../../common/utils/api-error.js';

export class AdminService {
  /**
   * Paginated list of all users, sorted reverse-chronologically.
   * Utilizes the single index: { createdAt: -1 } on the User collection.
   */
  static async getUsers({ page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments()
    ]);

    return { users, total, page, limit };
  }

  /**
   * Admin creates a new user with designated role and interests
   */
  static async createUser({ name, email, password, role = 'user', interests = [] }) {
    const existing = await User.findOne({ email });
    if (existing) {
      throw new ConflictError('A user with this email address already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const cleanInterests = Array.isArray(interests)
      ? interests.map((i) => i.toString().trim().toLowerCase()).filter(Boolean)
      : [];

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      interests: cleanInterests
    });

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      interests: user.interests,
      createdAt: user.createdAt
    };
  }

  /**
   * Admin updates an existing user
   */
  static async updateUser(userId, updateData) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestError('Invalid user ID');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (updateData.email && updateData.email !== user.email) {
      const emailTaken = await User.findOne({ email: updateData.email });
      if (emailTaken) {
        throw new ConflictError('Email address is already in use by another account');
      }
      user.email = updateData.email;
    }

    if (updateData.name) user.name = updateData.name;
    if (updateData.role) user.role = updateData.role;
    if (updateData.interests) {
      user.interests = Array.isArray(updateData.interests)
        ? updateData.interests.map((i) => i.toString().trim().toLowerCase()).filter(Boolean)
        : [];
    }

    if (updateData.password) {
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(updateData.password, salt);
    }

    await user.save();

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      interests: user.interests,
      updatedAt: user.updatedAt
    };
  }

  /**
   * Admin removes user and cleans up their associated notes and posts
   */
  static async deleteUser(userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestError('Invalid user ID');
    }

    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Cascade delete user's personal notes and posts
    await Promise.all([
      User.findByIdAndDelete(userId),
      Note.deleteMany({ userId: new mongoose.Types.ObjectId(userId) }),
      Post.deleteMany({ authorId: new mongoose.Types.ObjectId(userId) })
    ]);

    return { id: userId, message: 'User and associated data successfully deleted' };
  }
}

