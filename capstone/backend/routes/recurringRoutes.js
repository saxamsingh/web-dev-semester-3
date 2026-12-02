import { Router } from 'express';
import { body } from 'express-validator';
import {
  listRecurring,
  createRecurring,
  updateRecurring,
  recordRecurringNow,
  deleteRecurring,
} from '../controllers/recurringController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', listRecurring);
router.post(
  '/',
  [
    body('title').trim().isLength({ min: 2, max: 100 }).withMessage('Title must be 2-100 characters'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('frequency').optional().isIn(['weekly', 'monthly', 'yearly']),
    body('nextDueDate').isISO8601().withMessage('Provide a valid next due date'),
  ],
  validate,
  createRecurring
);
router.put('/:id', updateRecurring);
router.post('/:id/record', recordRecurringNow);
router.delete('/:id', deleteRecurring);

export default router;
