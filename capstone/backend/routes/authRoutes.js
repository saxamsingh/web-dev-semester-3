import { Router } from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  demoLogin,
  logout,
  getMe,
  updateProfile,
  updatePassword,
  createCustomCategory,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('currency')
      .optional()
      .isIn(['INR', 'USD', 'EUR', 'GBP'])
      .withMessage('Unsupported currency'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post('/demo', demoLogin);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

router.put(
  '/profile',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('currency').optional().isIn(['INR', 'USD', 'EUR', 'GBP']).withMessage('Unsupported currency'),
    body('monthlyIncomeTarget')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Income target must be zero or positive'),
  ],
  validate,
  updateProfile
);

router.put(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters'),
  ],
  validate,
  updatePassword
);

router.post(
  '/categories',
  protect,
  [
    body('name').trim().isLength({ min: 2, max: 40 }).withMessage('Category name must be 2-40 characters'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  ],
  validate,
  createCustomCategory
);

export default router;
