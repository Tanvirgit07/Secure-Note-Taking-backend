import mongoose from 'mongoose';
import { User } from './user.model.js';
import { NotFoundError, BadRequestError } from '../../common/utils/api-error.js';

export class UserService {
  /**
   * Aggregation 1: Group users by their interests using $unwind and $group.
   * Utilizes the multikey index: { interests: 1 } on the User collection.
   */
  static async getGroupedByInterests() {
    const pipeline = [
      // Filter out users who have empty or non-existent interests array before unwinding
      {
        $match: {
          interests: { $exists: true, $ne: [] }
        }
      },
      // Deconstruct the interests array to output a document for each interest
      {
        $unwind: '$interests'
      },
      // Group by interest name and push user details into an array
      {
        $group: {
          _id: '$interests',
          count: { $sum: 1 },
          users: {
            $push: {
              id: '$_id',
              name: '$name',
              email: '$email',
              role: '$role'
            }
          }
        }
      },
      // Sort alphabetically by interest name
      {
        $sort: { _id: 1 }
      },
      // Format output nicely for frontend
      {
        $project: {
          _id: 0,
          interest: '$_id',
          count: 1,
          users: 1
        }
      }
    ];

    const result = await User.aggregate(pipeline);
    return result;
  }

  /**
   * Aggregation 2: Fetch a specific user along with all their posts using a single $lookup pipeline.
   * Utilizes the compound index: { authorId: 1, createdAt: -1 } on the Post collection.
   */
  static async getUserWithPosts(userId) {
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      throw new BadRequestError('Invalid user ID format');
    }

    const objectId = new mongoose.Types.ObjectId(userId);

    const pipeline = [
      // Step 1: Match the specific user
      {
        $match: { _id: objectId }
      },
      // Step 2: Perform single aggregation lookup to join posts collection
      {
        $lookup: {
          from: 'posts',
          localField: '_id',
          foreignField: 'authorId',
          pipeline: [
            { $sort: { createdAt: -1 } } // Sort user's posts reverse chronologically
          ],
          as: 'posts'
        }
      },
      // Step 3: Project necessary fields and exclude sensitive data
      {
        $project: {
          password: 0
        }
      }
    ];

    const results = await User.aggregate(pipeline);

    if (!results || results.length === 0) {
      throw new NotFoundError('User not found');
    }

    return results[0];
  }

  /**
   * Get public summary list of active users (for dropdowns / author filters)
   */
  static async getPublicUsers() {
    return User.find({}, 'name email role interests createdAt').sort({ name: 1 });
  }
}

