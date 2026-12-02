import { useState, useEffect, useCallback, useMemo } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Trash2, Check, Pause, Play, CalendarClock } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatShortDate, toInputDate } from '../lib/format';
import CategoryIcon, { getCategoryColor } from '../components/CategoryIcon';
import ConfirmDialog from '../components/ConfirmDialog';
import Panel from '../components/Panel';

export default function RecurringPage() {
  const { user, categories } = useAuth();
  const { pushToast } = useToast();
  const { triggerRefresh } = useOutletContext();

  const [rules, setRules] = useState([]);
  const [summary, setSummary] = useState({
    monthlyExpenseCommitment: 0,
    monthlyIncomeExpected: 0,
    activeCount: 0,
  });
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Subscriptions');
  const [frequency, setFrequency] = useState('monthly');
  const [nextDueDate, setNextDueDate] = useState(toInputDate());
  const [saving, setSaving] = useState(false);

  const [recordingId, setRecordingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';

  const catOptions = useMemo(() => {
    const filtered = categories.filter((c) => c.type === type).map((c) => c.name);
    if (filtered.length > 0) return filtered;
    return type === 'income'
      ? ['Salary', 'Freelance', 'Investments']
      : ['Housing & Rent', 'Subscriptions', 'Utilities & Internet', 'Health & Fitness'];
  }, [categories, type]);

  useEffect(() => {
    if (!catOptions.includes(category)) {
      setCategory(catOptions[0] || '');
    }
  }, [catOptions, category]);

  const fetchRules = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/recurring');
      setRules(data.rules);
      setSummary(data.summary);
    } catch (err) {
      pushToast(err.message || 'Could not load recurring schedules.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || parseFloat(amount) <= 0) {
      pushToast('Enter a valid title and positive amount.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.post('/recurring', {
        title: title.trim(),
        amount: Number(amount),
        type,
        category,
        frequency,
        nextDueDate,
      });
      pushToast(`Added recurring schedule "${title.trim()}".`);
      setTitle('');
      setAmount('');
      fetchRules();
    } catch (err) {
      pushToast(err.message || 'Could not create schedule.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordNow = async (rule) => {
    setRecordingId(rule._id);
    try {
      const { data } = await api.post(`/recurring/${rule._id}/record`);
      pushToast(data.message);
      fetchRules();
      triggerRefresh();
    } catch (err) {
      pushToast(err.message || 'Could not record payment.', 'error');
    } finally {
      setRecordingId(null);
    }
  };

  const handleToggleActive = async (rule) => {
    try {
      await api.put(`/recurring/${rule._id}`, { active: !rule.active });
      pushToast(rule.active ? 'Schedule paused.' : 'Schedule resumed.');
      fetchRules();
    } catch (err) {
      pushToast(err.message || 'Update failed.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/recurring/${deleteTarget._id}`);
      pushToast('Recurring schedule removed.');
      setDeleteTarget(null);
      fetchRules();
    } catch (err) {
      pushToast(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">
          Recurring Bills & Subscriptions
        </h1>
        <p className="text-sm text-[#98A2AD] mt-0.5">
          Track fixed monthly commitments and log due payments into your ledger in one click.
        </p>
      </div>

      <Panel className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Fixed Monthly Outflow</p>
          <p className="font-mono-num text-2xl font-bold text-[#F06449] mt-1">
            {formatCurrency(summary.monthlyExpenseCommitment, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Expected Monthly Inflow</p>
          <p className="font-mono-num text-2xl font-bold text-[#7AE3B6] mt-1">
            {formatCurrency(summary.monthlyIncomeExpected, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Active Schedules</p>
          <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
            {summary.activeCount}
          </p>
        </div>
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-3.5">
          {loading ? (
            [1, 2, 3].map((i) => <div key={i} className="bento-panel p-5 animate-pulse h-20" />)
          ) : rules.length === 0 ? (
            <Panel className="p-12 text-center">
              <CalendarClock className="w-8 h-8 text-[#656E78] mx-auto mb-2" />
              <p className="text-base font-semibold text-[#F4F6F8]">No recurring rules set</p>
              <p className="text-sm text-[#98A2AD] mt-1">
                Add rent, broadband, streaming plans, or monthly salary to automate ledger entry.
              </p>
            </Panel>
          ) : (
            rules.map((rule, idx) => (
              <Panel
                key={rule._id}
                delay={idx * 0.04}
                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !rule.active ? 'opacity-55' : ''
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/[0.08]"
                    style={{
                      backgroundColor: `${getCategoryColor(rule.category)}26`,
                      color: '#E5F7EF',
                    }}
                  >
                    <CategoryIcon category={rule.category} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[#F4F6F8] truncate">{rule.title}</h3>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.07] text-[#98A2AD]">
                        {rule.frequency}
                      </span>
                      {rule.isOverdue && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F06449]/20 text-[#F06449]">
                          Overdue
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#98A2AD] mt-1">
                      {rule.category} · Next due:{' '}
                      <strong className="font-mono-num text-[#F4F6F8]">
                        {formatShortDate(rule.nextDueDate)}
                      </strong>
                      {rule.lastLoggedDate && ` · Last logged ${formatShortDate(rule.lastLoggedDate)}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <span
                    className={`font-mono-num text-base font-bold ${
                      rule.type === 'income' ? 'text-[#7AE3B6]' : 'text-[#F4F6F8]'
                    }`}
                  >
                    {rule.type === 'income' ? '+' : '-'}
                    {formatCurrency(rule.amount, currency)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {rule.active && (
                      <button
                        type="button"
                        disabled={recordingId === rule._id}
                        onClick={() => handleRecordNow(rule)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7AE3B6] text-[#071712] text-xs font-bold hover:bg-[#92ECC6] disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {recordingId === rule._id ? 'Logging...' : 'Log Now'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleToggleActive(rule)}
                      title={rule.active ? 'Pause schedule' : 'Resume schedule'}
                      className="p-1.5 rounded-lg border border-white/12 text-[#98A2AD] hover:bg-white/[0.07] hover:text-white cursor-pointer"
                    >
                      {rule.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rule)}
                      className="p-1.5 rounded-lg text-[#98A2AD] hover:bg-[#F06449]/15 hover:text-[#F06449] cursor-pointer"
                      aria-label={`Delete ${rule.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Panel>
            ))
          )}
        </div>

        <Panel delay={0.1} className="xl:col-span-4 p-6">
          <h2 className="text-lg font-bold text-[#F4F6F8]">Add Recurring Item</h2>
          <p className="text-xs text-[#98A2AD] mt-0.5">
            Track subscriptions, rent, utilities, or predictable monthly income.
          </p>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#090B0E] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  type === 'expense'
                    ? 'bg-[#F06449]/15 text-[#F06449] border border-[#F06449]/40'
                    : 'text-[#98A2AD]'
                }`}
              >
                Expense Bill
              </button>
              <button
                type="button"
                onClick={() => setType('income')}
                className={`py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  type === 'income'
                    ? 'bg-[#7AE3B6]/15 text-[#7AE3B6] border border-[#7AE3B6]/40'
                    : 'text-[#98A2AD]'
                }`}
              >
                Recurring Income
              </button>
            </div>

            <div>
              <label htmlFor="rec-title" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Title
              </label>
              <input
                id="rec-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Spotify Duo or Monthly Rent"
                className="dark-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rec-amount" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Amount ({currency})
                </label>
                <input
                  id="rec-amount"
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="999"
                  className="dark-input font-mono-num w-full px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="rec-freq" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Frequency
                </label>
                <select
                  id="rec-freq"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="dark-input w-full px-3 py-2.5 text-sm"
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rec-cat" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Category
              </label>
              <select
                id="rec-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="dark-input w-full px-3.5 py-2.5 text-sm"
              >
                {catOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="rec-due" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Next Due Date
              </label>
              <input
                id="rec-due"
                type="date"
                required
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="dark-input font-mono-num w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Schedule'}
            </button>
          </form>
        </Panel>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete recurring schedule?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from your recurring list? Past logged transactions remain untouched.`
            : ''
        }
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
