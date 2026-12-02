import { Router } from 'express';
import { body } from 'express-validator';
import {
  getAdminOverview,
  toggleUserStatus,
  createDefaultCategory,
  deleteDefaultCategory,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.patch('/users/:id/toggle', toggleUserStatus);
router.post(
  '/categories',
  [
    body('name').trim().isLength({ min: 2, max: 40 }).withMessage('Category name must be 2-40 characters'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  ],
  validate,
  createDefaultCategory
);
router.delete('/categories/:id', deleteDefaultCategory);

export default router;
