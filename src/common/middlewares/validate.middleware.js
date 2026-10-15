import { BadRequestError } from '../utils/api-error.js';

export const validate = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync(req[source]);
      try {
        req[source] = parsed;
      } catch {
        try {
          Object.defineProperty(req, source, {
            value: parsed,
            writable: true,
            enumerable: true,
            configurable: true
          });
        } catch {
          Object.assign(req[source], parsed);
        }
      }
      next();
    } catch (error) {
      if (error.errors && Array.isArray(error.errors)) {
        const issues = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return next(new BadRequestError('Validation failed', issues));
      }
      next(error);
    }
  };
};

