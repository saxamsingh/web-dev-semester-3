import { Router } from 'express';
import { body } from 'express-validator';
import {
  listBudgets,
  upsertBudget,
  updateBudget,
  deleteBudget,
} from '../controllers/budgetController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', listBudgets);
router.post(
  '/',
  [
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('month').matches(/^\d{4}-(0[1-9]|1[0-2])$/).withMessage('Month must be YYYY-MM'),
    body('limitAmount').isFloat({ min: 1 }).withMessage('Budget limit must be at least 1'),
    body('alertThreshold')
      .optional()
      .isInt({ min: 50, max: 100 })
      .withMessage('Alert threshold must be between 50 and 100'),
  ],
  validate,
  upsertBudget
);
router.put(
  '/:id',
  [
    body('limitAmount').optional().isFloat({ min: 1 }).withMessage('Budget limit must be at least 1'),
    body('alertThreshold')
      .optional()
      .isInt({ min: 50, max: 100 })
      .withMessage('Alert threshold must be between 50 and 100'),
  ],
  validate,
  updateBudget
);
router.delete('/:id', deleteBudget);

export default router;
