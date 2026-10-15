import { ForbiddenError, UnauthorizedError } from '../utils/api-error.js';

export const requireRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('User authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `Forbidden: Access requires one of [${allowedRoles.join(', ')}] roles, your role is '${req.user.role}'`
        )
      );
    }

    next();
  };
};

