import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  CalendarClock,
  FileBarChart2,
  ShieldCheck,
  Settings,
  Plus,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import TransactionDrawer from './TransactionDrawer';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/recurring', label: 'Recurring', icon: CalendarClock },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const openNewTransaction = () => {
    setEditingTx(null);
    setDrawerOpen(true);
  };

  const openEditTransaction = (tx) => {
    setEditingTx(tx);
    setDrawerOpen(true);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openNewTransaction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const navLinks =
    user?.role === 'admin'
      ? [...NAV_ITEMS, { to: '/admin', label: 'Admin', icon: ShieldCheck }]
      : NAV_ITEMS;

  return (
    <div className="min-h-screen flex flex-col bg-[#08090B] text-[#F4F6F8]">
      <header className="no-print sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090B]/90 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-6 h-16 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-xl text-[#98A2AD] hover:bg-white/[0.06] hover:text-white cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <NavLink to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-xl bg-[#132922] border border-[#7AE3B6]/30 flex items-center justify-center group-hover:border-[#7AE3B6]/60 transition-colors">
                <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                  <path
                    d="M4 18V6l5.5 7.5L15 6v12M19.5 6v12"
                    stroke="#7AE3B6"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div className="hidden sm:block">
                <span className="font-display text-base xl:text-lg font-bold tracking-tight text-[#F4F6F8] block leading-none">
                  Monetra
                </span>
                <span className="hidden xl:block text-[10px] font-mono-num text-[#7AE3B6] tracking-wide mt-0.5">
                  PERSONAL FINANCE
                </span>
              </div>
            </NavLink>
          </div>

          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-0.5 p-1 rounded-full bg-[#13151A] border border-white/[0.08]"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-2.5 xl:px-3.5 py-1.5 xl:py-2 rounded-full text-[11px] xl:text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#F4F6F8] text-[#08090B]'
                        : 'text-[#98A2AD] hover:text-[#F4F6F8]'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span className="whitespace-nowrap">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
            <button
              type="button"
              onClick={openNewTransaction}
              className="inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-full bg-[#7AE3B6] text-[#071712] font-bold text-xs hover:bg-[#92ECC6] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Record Entry</span>
              <kbd className="hidden xl:inline font-mono-num text-[10px] px-1.5 py-0.5 rounded-full bg-[#071712]/15 text-[#071712]">
                N
              </kbd>
            </button>

            <NavLink
              to="/settings"
              title="Settings"
              aria-label="Settings"
              className={({ isActive }) =>
                `p-2 rounded-full border transition-colors ${
                  isActive
                    ? 'bg-white text-[#08090B] border-white'
                    : 'bg-[#13151A] text-[#98A2AD] border-white/[0.08] hover:text-white'
                }`
              }
            >
              <Settings className="w-4 h-4" />
            </NavLink>

            <div className="hidden sm:flex items-center gap-2.5 pl-2 pr-1.5 py-1 rounded-full bg-[#13151A] border border-white/[0.08]">
              <div className="w-7 h-7 rounded-full bg-[#1A3B30] border border-[#7AE3B6]/40 text-[#7AE3B6] font-display font-bold text-xs flex items-center justify-center">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="pr-1 hidden xl:block">
                <p className="text-xs font-semibold text-[#F4F6F8] leading-none">{user?.name}</p>
                <p className="text-[10px] text-[#7E8894] mt-0.5 leading-none">
                  {user?.role === 'admin' ? 'Administrator' : user?.currency || 'INR'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-full text-[#98A2AD] hover:bg-white/[0.08] hover:text-[#F06449] transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {mobileMenuOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex bg-black/65 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="w-64 bg-[#0F1216] border-r border-white/10 h-full flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <span className="font-display font-bold text-lg text-[#F4F6F8]">Monetra</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#98A2AD] hover:text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        isActive
                          ? 'bg-white text-[#08090B]'
                          : 'text-[#98A2AD] hover:bg-white/[0.06] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </NavLink>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                <p className="text-xs text-[#7E8894] truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-lg text-[#98A2AD] hover:text-[#F06449] cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8 max-w-[1440px] w-full mx-auto">
        <Outlet
          context={{
            openNewTransaction,
            openEditTransaction,
            refreshVersion,
            triggerRefresh: () => setRefreshVersion((v) => v + 1),
          }}
        />
      </main>

      <TransactionDrawer
        open={drawerOpen}
        initialTransaction={editingTx}
        onClose={() => setDrawerOpen(false)}
        onSaved={() => setRefreshVersion((v) => v + 1)}
      />
    </div>
  );
}
