import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, UserCheck, Eye, EyeOff, TrendingUp, PieChart, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const { login, register, demoLogin } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        await register({ name: name.trim(), email: email.trim(), password, currency });
        pushToast('Welcome to Monetra! Your ledger is ready.');
      } else {
        await login(email.trim(), password);
        pushToast('Signed in successfully.');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (role) => {
    setError('');
    setBusy(true);
    try {
      await demoLogin(role);
      pushToast(
        role === 'admin'
          ? 'Signed into Demo Admin account.'
          : 'Loaded Demo Personal Ledger with 6 months of transactions.'
      );
      navigate(role === 'admin' ? '/admin' : '/', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#08090B] text-[#F4F6F8]">
      {/* Left Brand & Architecture Overview Panel */}
      <div className="lg:col-span-6 relative p-8 sm:p-12 lg:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-gradient-to-br from-[#0B1411] via-[#08090B] to-[#08090B]">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#132922] border border-[#7AE3B6]/40 flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                <path
                  d="M4 18V6l5.5 7.5L15 6v12M19.5 6v12"
                  stroke="#7AE3B6"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <span className="font-display text-2xl font-bold tracking-tight block leading-none">
                Monetra
              </span>
              <span className="font-mono-num text-[10px] text-[#7AE3B6] tracking-[0.18em]">
                PERSONAL FINANCE LEDGER
              </span>
            </div>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-[1.08] mt-12 text-[#F4F6F8] max-w-xl">
            Every rupee tracked, every <span className="text-[#7AE3B6]">budget</span> visible before it breaks.
          </h1>

          <p className="text-[#98A2AD] text-sm sm:text-base mt-5 leading-relaxed max-w-lg">
            Record daily income and expenses, enforce monthly category caps, monitor recurring
            bills, and plan savings goals in one clean MERN stack workspace.
          </p>

          {/* Clean 3-Row Feature Preview Card */}
          <div className="mt-10 bento-panel p-5 max-w-md space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
              <div>
                <p className="text-[11px] text-[#98A2AD]">Monthly Retention</p>
                <p className="font-mono-num text-xl font-bold text-[#7AE3B6]">+52% Saved</p>
              </div>
              <span className="font-mono-num text-xs px-2.5 py-1 rounded-full bg-[#7AE3B6]/15 text-[#7AE3B6] border border-[#7AE3B6]/30">
                MERN + JWT
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="bento-subpanel p-3">
                <TrendingUp className="w-4 h-4 text-[#7AE3B6] mb-1.5" />
                <p className="font-semibold text-[#F4F6F8]">6-Mo Cashflow</p>
                <p className="text-[11px] text-[#656E78] mt-0.5">Curve &amp; Bars</p>
              </div>
              <div className="bento-subpanel p-3">
                <PieChart className="w-4 h-4 text-[#60A5FA] mb-1.5" />
                <p className="font-semibold text-[#F4F6F8]">Budget Caps</p>
                <p className="text-[11px] text-[#656E78] mt-0.5">Live Alerts</p>
              </div>
              <div className="bento-subpanel p-3">
                <Target className="w-4 h-4 text-[#F5B041] mb-1.5" />
                <p className="font-semibold text-[#F4F6F8]">Goals &amp; Bills</p>
                <p className="text-[11px] text-[#656E78] mt-0.5">1-Click Log</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs text-[#656E78]">
          <span>MERN Capstone · React, Express, MongoDB Aggregation &amp; JWT RBAC</span>
          <span className="font-mono-num text-[#7AE3B6]">INR · USD · EUR · GBP</span>
        </div>
      </div>

      {/* Right Sign-In / Sign-Up Card */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="bento-panel p-7 sm:p-9">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#090B0E] border border-white/[0.08] mb-7">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#F4F6F8] text-[#08090B]'
                    : 'text-[#98A2AD] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#F4F6F8] text-[#08090B]'
                    : 'text-[#98A2AD] hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="text-2xl font-bold text-[#F4F6F8]">
              {mode === 'login' ? 'Welcome back' : 'Open your ledger'}
            </h2>
            <p className="text-sm text-[#98A2AD] mt-1">
              {mode === 'login'
                ? 'Sign in with your account or launch a pre-seeded demo workspace.'
                : 'Start tracking expenses, category budgets, and savings milestones.'}
            </p>

            {error && (
              <div className="mt-5 px-3.5 py-2.5 rounded-xl bg-[#F06449]/15 border border-[#F06449]/40 text-sm text-[#FF9B87]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="dark-input w-full px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="dark-input w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="dark-input w-full px-3.5 py-2.5 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#656E78] hover:text-[#F4F6F8] cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-currency" className="block text-xs font-semibold text-[#98A2AD] mb-1.5">
                    Default Currency
                  </label>
                  <select
                    id="auth-currency"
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
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#7AE3B6] text-[#071712] text-sm font-bold hover:bg-[#92ECC6] disabled:opacity-60 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-white/[0.08]">
              <p className="text-xs font-semibold text-[#98A2AD] mb-3">
                Instant Demo Workspaces (Pre-seeded MongoDB Data)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemo('user')}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/12 bg-[#0D0F13] hover:bg-white/[0.06] text-xs font-semibold text-[#F4F6F8] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-[#7AE3B6]" />
                  Demo User
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemo('admin')}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-white/12 bg-[#0D0F13] hover:bg-white/[0.06] text-xs font-semibold text-[#F4F6F8] transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#60A5FA]" />
                  Demo Admin
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
