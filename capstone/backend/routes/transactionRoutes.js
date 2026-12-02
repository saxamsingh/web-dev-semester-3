import { Router } from 'express';
import { body } from 'express-validator';
import {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  exportTransactionsCsv,
} from '../controllers/transactionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

const transactionValidation = [
  body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Description must be 2-120 characters'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('date').optional().isISO8601().withMessage('Provide a valid date'),
  body('paymentMethod')
    .optional()
    .isIn(['UPI', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Cash', 'Wallet'])
    .withMessage('Invalid payment method'),
  body('notes').optional().isLength({ max: 400 }).withMessage('Notes cannot exceed 400 characters'),
];

router.get('/', listTransactions);
router.get('/export/csv', exportTransactionsCsv);
router.post('/', transactionValidation, validate, createTransaction);
router.put(
  '/:id',
  [
    body('title').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Description must be 2-120 characters'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be greater than zero'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
    body('date').optional().isISO8601().withMessage('Provide a valid date'),
  ],
  validate,
  updateTransaction
);
router.delete('/:id', deleteTransaction);

export default router;
