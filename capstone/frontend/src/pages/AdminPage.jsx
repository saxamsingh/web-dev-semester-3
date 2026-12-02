import { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Plus, Trash2, Users, Layers } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatShortDate } from '../lib/format';
import Panel from '../components/Panel';

export default function AdminPage() {
  const { user, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState('expense');
  const [savingCat, setSavingCat] = useState(false);

  const currency = user?.currency || 'INR';

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/overview');
      setOverview(data);
    } catch (err) {
      pushToast(err.message || 'Could not load admin dashboard.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleToggleUser = async (targetUser) => {
    try {
      const { data } = await api.patch(`/admin/users/${targetUser._id}/toggle`);
      pushToast(data.message);
      loadAdmin();
    } catch (err) {
      pushToast(err.message || 'Action failed.', 'error');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (catName.trim().length < 2) return;
    setSavingCat(true);
    try {
      const { data } = await api.post('/admin/categories', {
        name: catName.trim(),
        type: catType,
      });
      pushToast(data.message);
      setCatName('');
      await Promise.all([loadAdmin(), refreshProfile()]);
    } catch (err) {
      pushToast(err.message || 'Could not add category.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      const { data } = await api.delete(`/admin/categories/${catId}`);
      pushToast(data.message);
      await Promise.all([loadAdmin(), refreshProfile()]);
    } catch (err) {
      pushToast(err.message || 'Could not delete category.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#132922] border border-[#7AE3B6]/40 text-[#7AE3B6] flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Admin Console</h1>
          <p className="text-sm text-[#98A2AD]">
            Role-based platform administration: user access control and global category taxonomy.
          </p>
        </div>
      </div>

      {loading || !overview ? (
        <div className="bento-panel p-12 animate-pulse h-64" />
      ) : (
        <>
          <Panel className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07]">
            <div className="p-5">
              <p className="text-xs font-medium text-[#98A2AD]">Registered Users</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
                {overview.stats.totalUsers}
                <span className="text-xs font-sans font-normal text-[#7AE3B6] ml-2">
                  ({overview.stats.activeUsers} active)
                </span>
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#98A2AD]">Ledger Entries</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
                {overview.stats.totalTransactions}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#98A2AD]">Tracked Income Volume</p>
              <p className="font-mono-num text-2xl font-bold text-[#7AE3B6] mt-1">
                {formatCurrency(overview.stats.totalIncomeVolume, currency, { compact: true })}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-[#98A2AD]">Budgets & Goals</p>
              <p className="font-mono-num text-2xl font-bold text-[#F4F6F8] mt-1">
                {overview.stats.totalBudgets} / {overview.stats.totalGoals}
              </p>
            </div>
          </Panel>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <Panel delay={0.08} className="xl:col-span-7">
              <div className="px-6 py-4 border-b border-white/[0.07] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#7AE3B6]" />
                <h2 className="text-lg font-bold text-[#F4F6F8]">User Directory</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-[#0D0F13] border-b border-white/[0.07] text-xs font-semibold text-[#98A2AD]">
                      <th className="py-3 px-5">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4 text-right">Entries</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05]">
                    {overview.users.map((u) => (
                      <tr key={u._id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 px-5">
                          <p className="font-semibold text-[#F4F6F8]">{u.name}</p>
                          <p className="text-xs text-[#98A2AD]">
                            {u.email} · Joined {formatShortDate(u.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              u.role === 'admin'
                                ? 'bg-[#7AE3B6]/15 text-[#7AE3B6] border border-[#7AE3B6]/30'
                                : 'bg-white/[0.08] text-[#98A2AD]'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-[#F4F6F8]">
                          {u.transactionCount}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              u.isActive ? 'text-[#7AE3B6]' : 'text-[#F06449]'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {String(u._id) !== String(user?.id) && (
                            <button
                              type="button"
                              onClick={() => handleToggleUser(u)}
                              className="px-3 py-1 rounded-lg border border-white/12 text-xs font-semibold text-[#D2D8DF] hover:bg-white/[0.07] cursor-pointer"
                            >
                              {u.isActive ? 'Disable' : 'Activate'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel delay={0.12} className="xl:col-span-5 p-6">
              <div className="flex items-center gap-2 mb-4">
                <Layers className="w-4 h-4 text-[#7AE3B6]" />
                <h2 className="text-lg font-bold text-[#F4F6F8]">Global Default Categories</h2>
              </div>

              <form onSubmit={handleAddCategory} className="flex gap-2 mb-5">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="New global category..."
                  className="dark-input flex-1 px-3 py-2 text-sm"
                />
                <select
                  value={catType}
                  onChange={(e) => setCatType(e.target.value)}
                  className="dark-input px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
                <button
                  type="submit"
                  disabled={savingCat}
                  className="px-3 py-2 rounded-xl bg-[#7AE3B6] text-[#071712] hover:bg-[#92ECC6] cursor-pointer"
                  aria-label="Add global category"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </form>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {overview.defaultCategories.map((cat) => (
                  <div
                    key={cat._id}
                    className="bento-subpanel px-3.5 py-2.5 flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="font-medium text-[#F4F6F8]">{cat.name}</span>
                      <span className="text-[10px] uppercase font-bold text-[#656E78]">
                        {cat.type}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat._id)}
                      className="p-1 text-[#656E78] hover:text-[#F06449] cursor-pointer"
                      aria-label={`Remove ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
