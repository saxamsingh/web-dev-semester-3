import { validationResult } from 'express-validator';

export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((item) => ({
    field: item.path,
    message: item.msg,
  }));

  return res.status(422).json({
    success: false,
    message: errors[0]?.message || 'Validation failed. Check the highlighted fields.',
    errors,
  });
}
