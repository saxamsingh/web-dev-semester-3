import { useState, useEffect, useMemo } from 'react';
import { X, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import api from '../lib/api';
import { toInputDate } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAYMENT_METHODS = ['UPI', 'Credit Card', 'Debit Card', 'Bank Transfer', 'Cash', 'Wallet'];

const FALLBACK_EXPENSE_CATS = [
  'Housing & Rent',
  'Groceries',
  'Dining & Coffee',
  'Transport & Fuel',
  'Utilities & Internet',
  'Subscriptions',
  'Shopping',
  'Health & Fitness',
  'Education',
  'Travel',
];

const FALLBACK_INCOME_CATS = ['Salary', 'Freelance', 'Investments', 'Cashback & Refunds'];

export default function TransactionDrawer({ open, initialTransaction, onClose, onSaved }) {
  const { categories, user } = useAuth();
  const { pushToast } = useToast();

  const [type, setType] = useState('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [date, setDate] = useState(toInputDate());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const categoryOptions = useMemo(() => {
    const filtered = categories.filter((c) => c.type === type).map((c) => c.name);
    if (filtered.length > 0) return filtered;
    return type === 'income' ? FALLBACK_INCOME_CATS : FALLBACK_EXPENSE_CATS;
  }, [categories, type]);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTransaction) {
      setType(initialTransaction.type);
      setTitle(initialTransaction.title);
      setAmount(String(initialTransaction.amount));
      setCategory(initialTransaction.category);
      setDate(toInputDate(initialTransaction.date));
      setPaymentMethod(initialTransaction.paymentMethod || 'UPI');
      setNotes(initialTransaction.notes || '');
    } else {
      setType('expense');
      setTitle('');
      setAmount('');
      setCategory('Groceries');
      setDate(toInputDate());
      setPaymentMethod('UPI');
      setNotes('');
    }
  }, [open, initialTransaction]);

  useEffect(() => {
    if (!categoryOptions.includes(category)) {
      setCategory(categoryOptions[0] || '');
    }
  }, [categoryOptions, category]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = parseFloat(amount);
    if (!title.trim() || title.trim().length < 2) {
      setError('Enter a clear description (at least 2 characters).');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (!category) {
      setError('Select a category.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: numericAmount,
        type,
        category,
        date,
        paymentMethod,
        notes: notes.trim(),
      };

      if (initialTransaction?._id) {
        await api.put(`/transactions/${initialTransaction._id}`, payload);
        pushToast('Transaction updated.');
      } else {
        await api.post('/transactions', payload);
        pushToast('Transaction recorded.');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialTransaction ? 'Edit transaction' : 'Record transaction'}
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-drawer w-full max-w-md bg-[#111318] h-full border-l border-white/10 flex flex-col">
        <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#F4F6F8]">
              {initialTransaction ? 'Edit Transaction' : 'Record Transaction'}
            </h2>
            <p className="text-xs text-[#98A2AD] mt-0.5">
              Updates your cashflow chart, budgets, and Health Score immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#98A2AD] hover:bg-white/[0.07] hover:text-white cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0A0C0F] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'bg-[#F06449]/15 text-[#F06449] border border-[#F06449]/40'
                  : 'text-[#98A2AD] hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-[#7AE3B6]/15 text-[#7AE3B6] border border-[#7AE3B6]/40'
                  : 'text-[#98A2AD] hover:text-white'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Income
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F06449]/15 border border-[#F06449]/40 text-sm text-[#FF9B87]">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="tx-amount" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Amount ({user?.currency || 'INR'})
            </label>
            <input
              id="tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="dark-input font-mono-num w-full px-3.5 py-3 text-2xl font-semibold"
            />
          </div>

          <div>
            <label htmlFor="tx-title" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Description
            </label>
            <input
              id="tx-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={type === 'income' ? 'e.g. Monthly Salary or Client Retainer' : 'e.g. BigBasket Groceries'}
              className="dark-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="tx-category" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Category
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="dark-input w-full px-3.5 py-2.5 text-sm"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="tx-date" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="dark-input font-mono-num w-full px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="tx-method" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Payment Method
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="dark-input w-full px-3 py-2.5 text-sm"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-notes" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="tx-notes"
              rows={3}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receipt reference, merchant location, or split details..."
              className="dark-input w-full px-3.5 py-2.5 text-sm resize-none"
            />
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium rounded-xl border border-white/15 text-[#D2D8DF] hover:bg-white/[0.06] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-bold rounded-xl bg-[#7AE3B6] text-[#071712] hover:bg-[#92ECC6] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : initialTransaction
                  ? 'Save Changes'
                  : 'Record Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
