import { AppError } from '../utils/AppError.js';

/** Checks one part of the request and puts the clean result on req.valid. */
export const validate = (part, schema) => (req, res, next) => {
  const result = schema.safeParse(req[part] ?? {});
  if (!result.success) {
    throw new AppError(400, 'INVALID_INPUT', result.error.issues[0].message);
  }
  req.valid = { ...req.valid, [part]: result.data };
  next();
};
