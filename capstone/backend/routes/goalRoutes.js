import { Router } from 'express';
import { body } from 'express-validator';
import {
  listGoals,
  createGoal,
  updateGoal,
  contributeToGoal,
  deleteGoal,
} from '../controllers/goalController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

router.get('/', listGoals);
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Goal name must be 2-80 characters'),
    body('targetAmount').isFloat({ min: 1 }).withMessage('Target amount must be at least 1'),
    body('currentAmount')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Saved amount cannot be negative'),
    body('deadline').isISO8601().withMessage('Provide a valid target date'),
  ],
  validate,
  createGoal
);
router.put(
  '/:id',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('targetAmount').optional().isFloat({ min: 1 }),
    body('deadline').optional().isISO8601(),
  ],
  validate,
  updateGoal
);
router.post(
  '/:id/contribute',
  [
    body('amount').isFloat({ gt: 0 }).withMessage('Contribution amount must be greater than zero'),
    body('note').optional().isLength({ max: 160 }),
  ],
  validate,
  contributeToGoal
);
router.delete('/:id', deleteGoal);

export default router;
