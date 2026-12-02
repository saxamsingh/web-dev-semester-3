import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Trash2, CheckCircle2, ArrowUpRight, Calendar } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatShortDate } from '../lib/format';
import CategoryIcon from '../components/CategoryIcon';
import ConfirmDialog from '../components/ConfirmDialog';
import Panel from '../components/Panel';

const GOAL_COLORS = ['#7AE3B6', '#60A5FA', '#F5B041', '#C084FC', '#F06449'];
const GOAL_ICONS = [
  { key: 'shield', label: 'Emergency' },
  { key: 'laptop', label: 'Tech' },
  { key: 'plane', label: 'Travel' },
  { key: 'home', label: 'Home' },
  { key: 'graduation-cap', label: 'Education' },
  { key: 'target', label: 'General' },
];

export default function GoalsPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const { triggerRefresh } = useOutletContext();

  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ totalTarget: 0, totalSaved: 0, overallPercent: 0 });
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  });
  const [icon, setIcon] = useState('target');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [creating, setCreating] = useState(false);

  const [contribGoal, setContribGoal] = useState(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribNote, setContribNote] = useState('');
  const [logAsTx, setLogAsTx] = useState(true);
  const [contributing, setContributing] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/goals');
      setGoals(data.goals);
      setSummary(data.summary);
    } catch (err) {
      pushToast(err.message || 'Could not load savings goals.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!name.trim() || parseFloat(targetAmount) < 1) {
      pushToast('Enter a goal name and valid target amount.', 'error');
      return;
    }
    setCreating(true);
    try {
      await api.post('/goals', {
        name: name.trim(),
        targetAmount: Number(targetAmount),
        currentAmount: Number(currentAmount || 0),
        deadline,
        icon,
        color,
      });
      pushToast(`Created savings goal "${name.trim()}".`);
      setName('');
      setTargetAmount('');
      setCurrentAmount('');
      fetchGoals();
    } catch (err) {
      pushToast(err.message || 'Could not create goal.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleContribute = async (e) => {
    e.preventDefault();
    const amt = parseFloat(contribAmount);
    if (!contribGoal || Number.isNaN(amt) || amt <= 0) {
      pushToast('Enter a positive contribution amount.', 'error');
      return;
    }
    setContributing(true);
    try {
      await api.post(`/goals/${contribGoal._id}/contribute`, {
        amount: amt,
        note: contribNote.trim(),
        logAsTransaction: logAsTx,
      });
      pushToast(`Added ${formatCurrency(amt, currency)} to ${contribGoal.name}.`);
      setContribGoal(null);
      setContribAmount('');
      setContribNote('');
      fetchGoals();
      if (logAsTx) triggerRefresh();
    } catch (err) {
      pushToast(err.message || 'Contribution failed.', 'error');
    } finally {
      setContributing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/goals/${deleteTarget._id}`);
      pushToast('Savings goal deleted.');
      setDeleteTarget(null);
      fetchGoals();
    } catch (err) {
      pushToast(err.message || 'Failed to delete goal.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Savings Goals</h1>
        <p className="text-sm text-[#98A2AD] mt-0.5">
          Plan concrete milestones, track monthly savings velocity, and log transfers straight to
          your ledger.
        </p>
      </div>

      <Panel className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.07]">

        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Total Saved Across Goals</p>
          <p className="font-mono-num text-2xl font-bold text-[#7AE3B6] mt-1">
            {formatCurrency(summary.totalSaved, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Combined Target</p>
          <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
            {formatCurrency(summary.totalTarget, currency)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#98A2AD]">Overall Progress</p>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-mono-num text-2xl font-bold text-[#F4F6F8]">
              {summary.overallPercent}%
            </span>
            <div className="flex-1 h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7AE3B6]"
                style={{ width: `${summary.overallPercent}%` }}
              />
            </div>
          </div>
        </div>
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          {loading ? (
            [1, 2].map((i) => (
              <div key={i} className="bento-panel p-6 animate-pulse space-y-4">
                <div className="h-5 w-40 bg-white/[0.06] rounded" />
                <div className="h-2.5 w-full bg-white/[0.06] rounded-full" />
              </div>
            ))
          ) : goals.length === 0 ? (
            <Panel className="md:col-span-2 p-12 text-center">
              <p className="text-base font-semibold text-[#F4F6F8]">No savings goals yet</p>
              <p className="text-sm text-[#98A2AD] mt-1">
                Create a milestone like an emergency fund or travel reserve using the form.
              </p>
            </Panel>
          ) : (
            goals.map((goal, idx) => {
              const accent = goal.color === '#0F7B55' ? '#7AE3B6' : goal.color || '#7AE3B6';
              return (
                <Panel key={goal._id} delay={idx * 0.05} className="p-5 flex flex-col justify-between relative">
                  {/* Novamint-style subtle vertical fill backdrop */}
                  <div
                    className="absolute inset-y-0 left-0 pointer-events-none opacity-[0.06] transition-all duration-700"
                    style={{ width: `${goal.percent}%`, backgroundColor: accent }}
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/[0.08]"
                          style={{ backgroundColor: `${accent}20`, color: accent }}
                        >
                          <CategoryIcon icon={goal.icon} className="w-5 h-5" />
                        </span>
                        <div>
                          <h3 className="text-base font-bold text-[#F4F6F8]">{goal.name}</h3>
                          <p className="text-xs text-[#98A2AD] flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            Target: {formatShortDate(goal.deadline)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        className="p-1.5 rounded-lg text-[#656E78] hover:bg-[#F06449]/15 hover:text-[#F06449] cursor-pointer"
                        aria-label={`Delete ${goal.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono-num text-xl font-bold text-[#F4F6F8]">
                          {formatCurrency(goal.currentAmount, currency)}
                        </span>
                        <span className="font-mono-num text-xs text-[#98A2AD]">
                          of {formatCurrency(goal.targetAmount, currency)}
                        </span>
                      </div>

                      <div className="h-2.5 rounded-full bg-white/[0.07] mt-2.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${goal.percent}%`, backgroundColor: accent }}
                        />
                      </div>

                      <div className="flex items-center justify-between mt-2 text-xs text-[#98A2AD]">
                        <span className="font-mono-num font-bold" style={{ color: accent }}>
                          {goal.percent}% funded
                        </span>
                        {goal.status === 'completed' ? (
                          <span className="inline-flex items-center gap-1 text-[#7AE3B6] font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Reached
                          </span>
                        ) : (
                          <span className="font-mono-num">
                            Need {formatCurrency(goal.monthlyNeeded, currency)}/mo
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 mt-5 pt-4 border-t border-white/[0.07]">
                    {contribGoal?._id === goal._id ? (
                      <form onSubmit={handleContribute} className="space-y-2.5">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          autoFocus
                          value={contribAmount}
                          onChange={(e) => setContribAmount(e.target.value)}
                          placeholder={`Amount (${currency})`}
                          className="dark-input font-mono-num w-full px-3 py-2 text-sm"
                        />
                        <input
                          type="text"
                          value={contribNote}
                          onChange={(e) => setContribNote(e.target.value)}
                          placeholder="Optional note (e.g. Monthly sweep)"
                          className="dark-input w-full px-3 py-2 text-xs"
                        />
                        <label className="flex items-center gap-2 text-xs text-[#98A2AD] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={logAsTx}
                            onChange={(e) => setLogAsTx(e.target.checked)}
                            className="accent-[#7AE3B6]"
                          />
                          Also record transfer in Transactions ledger
                        </label>
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={contributing}
                            className="flex-1 py-2 rounded-lg bg-[#7AE3B6] text-[#071712] text-xs font-bold hover:bg-[#92ECC6] cursor-pointer"
                          >
                            {contributing ? 'Adding...' : 'Confirm Deposit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setContribGoal(null)}
                            className="px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-[#98A2AD] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setContribGoal(goal);
                          setContribAmount(String(goal.monthlyNeeded || 5000));
                        }}
                        className="w-full py-2 px-3 rounded-xl border border-white/12 bg-[#0D0F13] hover:bg-white/[0.06] text-xs font-semibold text-[#F4F6F8] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        Add Contribution
                        <ArrowUpRight className="w-3.5 h-3.5 text-[#7AE3B6]" />
                      </button>
                    )}
                  </div>
                </Panel>
              );
            })
          )}
        </div>

        <Panel delay={0.1} className="xl:col-span-4 p-6">
          <h2 className="text-lg font-bold text-[#F4F6F8]">New Savings Goal</h2>
          <p className="text-xs text-[#98A2AD] mt-0.5">
            Monetra calculates the exact monthly contribution needed to hit your deadline.
          </p>

          <form onSubmit={handleCreateGoal} className="mt-5 space-y-4">
            <div>
              <label htmlFor="goal-name" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Goal Name
              </label>
              <input
                id="goal-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Emergency Fund or Europe Trip"
                className="dark-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="goal-target" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Target ({currency})
                </label>
                <input
                  id="goal-target"
                  type="number"
                  min="1"
                  required
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  placeholder="150000"
                  className="dark-input font-mono-num w-full px-3 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="goal-saved" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Already Saved
                </label>
                <input
                  id="goal-saved"
                  type="number"
                  min="0"
                  value={currentAmount}
                  onChange={(e) => setCurrentAmount(e.target.value)}
                  placeholder="0"
                  className="dark-input font-mono-num w-full px-3 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="goal-deadline" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                Target Date
              </label>
              <input
                id="goal-deadline"
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="dark-input font-mono-num w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#98A2AD] mb-1.5">Icon & Accent</span>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {GOAL_ICONS.map((ic) => (
                  <button
                    key={ic.key}
                    type="button"
                    onClick={() => setIcon(ic.key)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border cursor-pointer ${
                      icon === ic.key
                        ? 'bg-[#7AE3B6] text-[#071712] border-[#7AE3B6] font-semibold'
                        : 'bg-[#0D0F13] text-[#98A2AD] border-white/10 hover:text-white'
                    }`}
                  >
                    <CategoryIcon icon={ic.key} className="w-3.5 h-3.5" />
                    {ic.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                {GOAL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full cursor-pointer ${
                      color === c ? 'ring-2 ring-offset-2 ring-offset-[#121418] ring-white' : ''
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {creating ? 'Creating...' : 'Create Savings Goal'}
            </button>
          </form>
        </Panel>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete savings goal?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" and its contribution history? Any linked transactions stay in your ledger.`
            : ''
        }
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
