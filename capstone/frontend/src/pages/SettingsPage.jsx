import { useState } from 'react';
import { Save, Plus, KeyRound } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Panel from '../components/Panel';

export default function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { pushToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = useState(
    String(user?.monthlyIncomeTarget || 85000)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [customCatName, setCustomCatName] = useState('');
  const [customCatType, setCustomCatType] = useState('expense');
  const [savingCat, setSavingCat] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', {
        name: name.trim(),
        currency,
        monthlyIncomeTarget: Number(monthlyIncomeTarget),
      });
      await refreshProfile();
      pushToast('Profile and currency preferences saved.');
    } catch (err) {
      pushToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddCustomCategory = async (e) => {
    e.preventDefault();
    if (customCatName.trim().length < 2) return;
    setSavingCat(true);
    try {
      await api.post('/auth/categories', {
        name: customCatName.trim(),
        type: customCatType,
      });
      setCustomCatName('');
      await refreshProfile();
      pushToast('Custom category added to your workspace.');
    } catch (err) {
      pushToast(err.message || 'Could not add category.', 'error');
    } finally {
      setSavingCat(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast('New password must be at least 6 characters.', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      pushToast('Password changed successfully.');
    } catch (err) {
      pushToast(err.message || 'Password update failed.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Workspace Settings</h1>
        <p className="text-sm text-[#98A2AD] mt-0.5">
          Manage your account profile, display currency, custom categories, and security.
        </p>
      </div>

      <Panel className="p-6">
        <h2 className="text-lg font-bold text-[#F4F6F8]">Profile & Currency</h2>
        <form onSubmit={handleSaveProfile} className="mt-5 grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Full Name
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="dark-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="set-currency" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Display Currency
            </label>
            <select
              id="set-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="dark-input w-full px-3.5 py-2.5 text-sm"
            >
              <option value="INR">INR (₹) — Indian Rupee</option>
              <option value="USD">USD ($) — US Dollar</option>
              <option value="EUR">EUR (€) — Euro</option>
              <option value="GBP">GBP (£) — British Pound</option>
            </select>
          </div>

          <div>
            <label htmlFor="set-target" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
              Monthly Income Target ({currency})
            </label>
            <input
              id="set-target"
              type="number"
              min="0"
              value={monthlyIncomeTarget}
              onChange={(e) => setMonthlyIncomeTarget(e.target.value)}
              className="dark-input font-mono-num w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </Panel>

      <Panel delay={0.06} className="p-6">
        <h2 className="text-lg font-bold text-[#F4F6F8]">Add Custom Category</h2>
        <p className="text-xs text-[#98A2AD] mt-0.5">
          Extend the default categories with labels tailored to your personal spending.
        </p>
        <form onSubmit={handleAddCustomCategory} className="mt-4 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={customCatName}
            onChange={(e) => setCustomCatName(e.target.value)}
            placeholder="e.g. Side Project Cloud Costs or Pet Care"
            className="dark-input flex-1 px-3.5 py-2.5 text-sm"
          />
          <select
            value={customCatType}
            onChange={(e) => setCustomCatType(e.target.value)}
            className="dark-input px-3.5 py-2.5 text-sm"
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
          <button
            type="submit"
            disabled={savingCat}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </form>
      </Panel>

      <Panel delay={0.12} className="p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#7AE3B6]" />
          <h2 className="text-lg font-bold text-[#F4F6F8]">Update Password</h2>
        </div>
        <form onSubmit={handleChangePassword} className="mt-4 grid sm:grid-cols-3 gap-4">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="dark-input px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (6+ chars)"
            className="dark-input px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={savingPwd}
            className="px-4 py-2.5 rounded-xl border border-white/15 bg-[#0D0F13] hover:bg-white/[0.06] text-sm font-semibold text-[#F4F6F8] cursor-pointer"
          >
            {savingPwd ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </Panel>
    </div>
  );
}
