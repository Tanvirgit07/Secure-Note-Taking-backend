import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../users/user.model.js';
import { ENV } from '../../config/env.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../common/utils/api-error.js';

export class AuthService {
  /**
   * Generate access token and refresh token pair
   */
  static generateTokens(user) {
    const accessToken = jwt.sign(
      {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      },
      ENV.JWT_SECRET,
      {
        expiresIn: ENV.JWT_EXPIRES_IN
      }
    );

    const refreshToken = jwt.sign(
      {
        id: user._id.toString()
      },
      ENV.JWT_REFRESH_SECRET,
      {
        expiresIn: ENV.JWT_REFRESH_EXPIRES_IN
      }
    );

    return {
      accessToken,
      refreshToken
    };
  }

  /**
   * Register a new user
   */
  static async register({ name, email, password, interests = [] }) {
    // Check if user already exists (uses { email: 1 } unique index)
    const existing = await User.findOne({ email });
    if (existing) {
      throw new ConflictError('A user with this email address already exists');
    }

    // Hash password securely with bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Normalize interests array: clean lowercase strings
    const cleanInterests = Array.isArray(interests)
      ? interests.map((i) => i.toString().trim().toLowerCase()).filter(Boolean)
      : [];

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      interests: cleanInterests,
      role: 'user' // Default role for public registration
    });

    const tokens = this.generateTokens(user);

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        interests: user.interests,
        createdAt: user.createdAt
      },
      ...tokens
    };
  }

  /**
   * Authenticate user with email and password
   */
  static async login({ email, password }) {
    // Find user by email and select password (uses { email: 1 } index)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = this.generateTokens(user);

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        interests: user.interests,
        createdAt: user.createdAt
      },
      ...tokens
    };
  }

  /**
   * Refresh Access Token using valid Refresh Token
   */
  static async refresh(refreshToken) {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is required');
    }

    try {
      // Verify refresh token signature
      const decoded = jwt.verify(refreshToken, ENV.JWT_REFRESH_SECRET);

      // Verify that user still exists in database
      const user = await User.findById(decoded.id);
      if (!user) {
        throw new UnauthorizedError('User account associated with this refresh token no longer exists');
      }

      // Generate a fresh access and refresh token pair
      const tokens = this.generateTokens(user);

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken
      };
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('Refresh token has expired. Please log in again.');
      }
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  /**
   * Get authenticated user profile
   */
  static async getMe(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found');
    }
    return user;
  }
}

