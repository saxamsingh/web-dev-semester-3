import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  getCurrentMonthKey,
  formatMonthHeading,
  shiftMonthKey,
} from '../lib/format';
import CategoryIcon, { getCategoryColor } from '../components/CategoryIcon';
import ConfirmDialog from '../components/ConfirmDialog';
import Panel from '../components/Panel';

export default function BudgetsPage() {
  const { user, categories } = useAuth();
  const { pushToast } = useToast();
  const { refreshVersion } = useOutletContext();

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState({
    totalBudgeted: 0,
    totalSpent: 0,
    totalRemaining: 0,
    exceededCount: 0,
    warningCount: 0,
  });
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('Groceries');
  const [limitAmount, setLimitAmount] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';

  const expenseCategories = useMemo(() => {
    const names = categories.filter((c) => c.type === 'expense').map((c) => c.name);
    return names.length > 0
      ? names
      : [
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
  }, [categories]);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/budgets?month=${month}`);
      setBudgets(data.budgets);
      setSummary(data.summary);
    } catch (err) {
      pushToast(err.message || 'Could not load budgets.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, pushToast]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets, refreshVersion]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const limit = parseFloat(limitAmount);
    if (Number.isNaN(limit) || limit < 1) {
      pushToast('Enter a valid monthly budget limit.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.post('/budgets', {
        category,
        month,
        limitAmount: limit,
        alertThreshold: Number(alertThreshold) || 80,
      });
      pushToast(`Saved ${formatCurrency(limit, currency)} cap for ${category}.`);
      setLimitAmount('');
      fetchBudgets();
    } catch (err) {
      pushToast(err.message || 'Could not save budget.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/budgets/${deleteTarget._id}`);
      pushToast(`Removed ${deleteTarget.category} budget.`);
      setDeleteTarget(null);
      fetchBudgets();
    } catch (err) {
      pushToast(err.message || 'Could not delete budget.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Monthly Budgets</h1>
          <p className="text-sm text-[#98A2AD] mt-0.5">
            Set spending ceilings per category and catch overruns before the month closes.
          </p>
        </div>

        <div className="inline-flex items-center bg-[#13151A] border border-white/[0.08] rounded-full p-1 self-start">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
            className="p-1.5 rounded-full text-[#98A2AD] hover:bg-white/[0.08] hover:text-white cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3.5 text-xs font-semibold text-[#F4F6F8] min-w-[132px] text-center">
            {formatMonthHeading(month)}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
            className="p-1.5 rounded-full text-[#98A2AD] hover:bg-white/[0.08] hover:text-white cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <Panel className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">

        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Total Planned</p>
          <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
            {formatCurrency(summary.totalBudgeted, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Spent Against Caps</p>
          <p className="font-mono-num text-2xl font-bold text-[#F06449] mt-1">
            {formatCurrency(summary.totalSpent, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Remaining Headroom</p>
          <p
            className={`font-mono-num text-2xl font-bold mt-1 ${
              summary.totalRemaining < 0 ? 'text-[#F06449]' : 'text-[#7AE3B6]'
            }`}
          >
            {formatCurrency(summary.totalRemaining, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Alerts Active</p>
          <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
            {summary.exceededCount + summary.warningCount}
            <span className="text-xs font-sans font-normal text-[#98A2AD] ml-2">
              ({summary.exceededCount} over, {summary.warningCount} near)
            </span>
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-4">
          {loading ? (
            [1, 2, 3].map((i) => (
              <div key={i} className="bento-panel p-6 animate-pulse space-y-3">
                <div className="h-4 w-40 bg-white/[0.06] rounded" />
                <div className="h-2.5 w-full bg-white/[0.06] rounded-full" />
              </div>
            ))
          ) : budgets.length === 0 ? (
            <Panel className="p-12 text-center">
              <p className="text-base font-semibold text-[#F4F6F8]">
                No category budgets configured for {formatMonthHeading(month)}
              </p>
              <p className="text-sm text-[#98A2AD] mt-1 max-w-md mx-auto">
                Use the panel on the right to add your first monthly cap. Monetra automatically
                sums matching expense transactions in real time.
              </p>
            </Panel>
          ) : (
            budgets.map((b, idx) => {
              const barColor =
                b.status === 'exceeded'
                  ? '#F06449'
                  : b.status === 'warning'
                    ? '#F5B041'
                    : '#7AE3B6';
              const StatusIcon = b.status === 'on_track' ? CheckCircle2 : AlertTriangle;

              return (
                <Panel key={b._id} delay={idx * 0.04} className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/[0.08]"
                        style={{
                          backgroundColor: `${getCategoryColor(b.category)}28`,
                          color: '#E5F7EF',
                        }}
                      >
                        <CategoryIcon category={b.category} className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="text-base font-bold text-[#F4F6F8]">{b.category}</h3>
                        <p className="text-xs text-[#98A2AD]">
                          {b.transactionCount} expense{b.transactionCount === 1 ? '' : 's'} · Warn at{' '}
                          {b.alertThreshold}%
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full"
                        style={{ backgroundColor: `${barColor}22`, color: barColor }}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {b.status === 'exceeded'
                          ? 'Over Budget'
                          : b.status === 'warning'
                            ? 'Near Cap'
                            : 'On Track'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCategory(b.category);
                          setLimitAmount(String(b.limitAmount));
                          setAlertThreshold(String(b.alertThreshold));
                        }}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-white/12 text-[#D2D8DF] hover:bg-white/[0.07] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        className="p-1.5 rounded-lg text-[#98A2AD] hover:bg-[#F06449]/15 hover:text-[#F06449] cursor-pointer"
                        aria-label={`Remove ${b.category} budget`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="relative h-2.5 rounded-full bg-white/[0.07] mt-4 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, b.percentUsed)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-white/45"
                      style={{ left: `${b.alertThreshold}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between mt-3 text-xs">
                    <span className="font-mono-num text-[#F4F6F8] font-semibold">
                      {formatCurrency(b.spent, currency)}{' '}
                      <span className="font-normal text-[#98A2AD]">
                        spent of {formatCurrency(b.limitAmount, currency)} ({b.percentUsed}%)
                      </span>
                    </span>
                    <span
                      className={`font-mono-num font-semibold ${
                        b.remaining < 0 ? 'text-[#F06449]' : 'text-[#7AE3B6]'
                      }`}
                    >
                      {b.remaining < 0
                        ? `${formatCurrency(Math.abs(b.remaining), currency)} exceeded`
                        : `${formatCurrency(b.remaining, currency)} available`}
                    </span>
                  </div>
                </Panel>
              );
            })
          )}
        </div>

        <Panel delay={0.1} className="xl:col-span-4 p-6">
          <h2 className="text-lg font-bold text-[#F4F6F8]">Set Category Cap</h2>
          <p className="text-xs text-[#98A2AD] mt-0.5">
            Applies to {formatMonthHeading(month)}. Saving an existing category updates its limit.
          </p>

          <form onSubmit={handleSaveBudget} className="mt-5 space-y-4">
            <div>
              <label htmlFor="budget-cat" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Expense Category
              </label>
              <select
                id="budget-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="dark-input w-full px-3.5 py-2.5 text-sm"
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="budget-limit" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Monthly Limit ({currency})
              </label>
              <input
                id="budget-limit"
                type="number"
                min="1"
                step="1"
                required
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                placeholder="e.g. 8000"
                className="dark-input font-mono-num w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="budget-thresh" className="text-xs font-semibold text-[#98A2AD]">
                  Warning Alert Threshold
                </label>
                <span className="font-mono-num text-xs font-bold text-[#7AE3B6]">
                  {alertThreshold}%
                </span>
              </div>
              <input
                id="budget-thresh"
                type="range"
                min="50"
                max="100"
                step="5"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value)}
                className="w-full accent-[#7AE3B6]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Budget Cap'}
            </button>
          </form>
        </Panel>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove budget cap?"
        message={
          deleteTarget
            ? `Delete the ${formatMonthHeading(month)} budget limit for "${deleteTarget.category}"? Your recorded transactions will not be affected.`
            : ''
        }
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
