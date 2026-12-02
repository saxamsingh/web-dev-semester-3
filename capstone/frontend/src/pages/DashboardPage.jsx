import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  CalendarClock,
  Target,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  formatShortDate,
  getCurrentMonthKey,
  formatMonthHeading,
  shiftMonthKey,
} from '../lib/format';
import CategoryIcon, { getCategoryColor } from '../components/CategoryIcon';
import Panel from '../components/Panel';
import CashflowChart from '../components/CashflowChart';
import SpendingArcGauge from '../components/SpendingArcGauge';
import SpendingHeatmap from '../components/SpendingHeatmap';

export default function DashboardPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const { openEditTransaction, refreshVersion, triggerRefresh } = useOutletContext();

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [txTab, setTxTab] = useState('all');
  const [recordingId, setRecordingId] = useState(null);

  const currency = user?.currency || 'INR';

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/analytics/summary?month=${month}`);
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary, refreshVersion]);

  const handleQuickRecordBill = async (ruleId) => {
    setRecordingId(ruleId);
    try {
      const res = await api.post(`/recurring/${ruleId}/record`);
      pushToast(res.data.message);
      triggerRefresh();
    } catch (err) {
      pushToast(err.message || 'Failed to record recurring bill.', 'error');
    } finally {
      setRecordingId(null);
    }
  };

  const filteredRecent = useMemo(() => {
    const list = data?.recentTransactions || [];
    if (txTab === 'all') return list;
    return list.filter((tx) => tx.type === txTab);
  }, [data, txTab]);

  const healthColor =
    data?.health?.tone === 'success'
      ? '#7AE3B6'
      : data?.health?.tone === 'warning'
        ? '#F5B041'
        : data?.health?.tone === 'danger'
          ? '#F06449'
          : '#60A5FA';

  const sparkBars = useMemo(() => {
    const trend = data?.cashflowTrend || [];
    if (trend.length === 0) return [32, 48, 40, 62, 54, 78, 66, 84, 72, 95, 88, 100];
    const maxNet = Math.max(1, ...trend.map((t) => Math.max(10, t.income)));
    return trend.flatMap((t) => [
      Math.max(22, Math.round((t.expense / maxNet) * 100)),
      Math.max(30, Math.round((t.income / maxNet) * 100)),
    ]);
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Cashflow Overview</h1>
          <p className="text-xs sm:text-sm text-[#98A2AD] mt-0.5">
            Live balances, 6-month trajectory, and budget pacing for {user?.name?.split(' ')[0]}.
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

      {error && (
        <div className="bento-panel p-4 border-[#F06449]/40 bg-[#2C1411] text-sm text-[#FFD8D0] flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchSummary}
            className="px-3 py-1 rounded-lg bg-[#F06449] text-white font-semibold text-xs cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* ROW 1: Hero Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-3 flex flex-col gap-5">
          <Panel className="p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#98A2AD]">Monthly Inflow</span>
              <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#7AE3B6]/15 text-[#7AE3B6] flex items-center gap-0.5">
                <ArrowDownLeft className="w-3 h-3" />
                {data ? `${data.kpis.incomeDeltaPct >= 0 ? '+' : ''}${data.kpis.incomeDeltaPct}%` : '--'}
              </span>
            </div>
            <div className="mt-4">
              {loading || !data ? (
                <div className="h-8 w-32 bg-white/[0.06] rounded animate-pulse" />
              ) : (
                <span className="font-mono-num text-2xl sm:text-[26px] font-bold text-[#F4F6F8]">
                  {formatCurrency(data.kpis.monthIncome, currency)}
                </span>
              )}
              <p className="text-[11px] text-[#656E78] mt-1">Compared to previous month</p>
            </div>
          </Panel>

          <Panel className="p-5 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#98A2AD]">Monthly Outflow</span>
              <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F06449]/15 text-[#F06449] flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" />
                {data ? `${data.kpis.expenseDeltaPct >= 0 ? '+' : ''}${data.kpis.expenseDeltaPct}%` : '--'}
              </span>
            </div>
            <div className="mt-4">
              {loading || !data ? (
                <div className="h-8 w-32 bg-white/[0.06] rounded animate-pulse" />
              ) : (
                <span className="font-mono-num text-2xl sm:text-[26px] font-bold text-[#F4F6F8]">
                  {formatCurrency(data.kpis.monthExpense, currency)}
                </span>
              )}
              <p className="text-[11px] text-[#656E78] mt-1">
                {data?.kpis?.monthTransactionsCount || 0} entries in {formatMonthHeading(month)}
              </p>
            </div>
          </Panel>
        </div>

        {/* Center 5 Cols: Luminous Total Balance Hero Card */}
        <section className="lg:col-span-5 balance-hero-card p-6 flex flex-col justify-between overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#0A261E]">Total Balance</span>
                <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#0A261E]/10 text-[#0A261E]">
                  {currency}
                </span>
              </div>
              <span className="font-mono-num text-[10px] tracking-[0.16em] text-[#0A261E]/55">
                ALL-TIME NET
              </span>
            </div>

            <div className="mt-5">
              {loading || !data ? (
                <div className="h-11 w-48 bg-[#0A261E]/10 rounded-lg animate-pulse" />
              ) : (
                <span className="font-mono-num text-4xl sm:text-[44px] font-bold text-[#071712] tracking-tight leading-none block">
                  {formatCurrency(data.kpis.netBalance, currency)}
                </span>
              )}
              <p className="text-xs font-medium text-[#0A261E]/70 mt-2">
                Net liquidity across all tracked accounts &amp; categories
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-8 flex items-end justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-bold px-3 py-1.5 rounded-full bg-white/85 text-[#0A261E] border border-[#0A261E]/10">
                {data
                  ? `${formatCurrency(data.kpis.monthSavings, currency, { signed: true })} this mo`
                  : '--'}
              </span>
              <Link
                to="/reports"
                className="font-mono-num text-xs font-bold px-3 py-1.5 rounded-full bg-[#0A261E] text-[#7AE3B6] hover:bg-[#123A2E] transition-colors"
              >
                Health {data?.health?.score ?? '--'}/100
              </Link>
            </div>

            <div className="flex items-end gap-[3px] h-12 shrink-0" aria-hidden="true">
              {sparkBars.slice(-12).map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${Math.max(18, h)}%` }}
                  className={`w-[4px] rounded-full ${
                    i % 2 === 1 ? 'bg-[#0A261E]' : 'bg-[#0A261E]/35'
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Right 4 Cols: Transaction History Panel */}
        <Panel className="lg:col-span-4 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#F4F6F8]">Transaction History</h2>
            <Link
              to="/transactions"
              className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#D2D8DF] transition-colors"
              title="Open full ledger"
              aria-label="Open full ledger"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="mt-3 flex items-center gap-1.5 p-1 rounded-full bg-[#0A0C0F] border border-white/[0.06]">
            {[
              { id: 'all', label: 'All' },
              { id: 'income', label: 'Income' },
              { id: 'expense', label: 'Spending' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTxTab(tab.id)}
                className={`flex-1 py-1 text-xs font-semibold rounded-full transition-colors cursor-pointer ${
                  txTab === tab.id
                    ? 'bg-[#F4F6F8] text-[#08090B]'
                    : 'text-[#98A2AD] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-3.5 flex-1 divide-y divide-white/[0.05]">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="py-2.5 animate-pulse flex justify-between">
                  <div className="h-4 w-36 bg-white/[0.06] rounded" />
                  <div className="h-4 w-16 bg-white/[0.06] rounded" />
                </div>
              ))
            ) : filteredRecent.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#656E78]">
                No matching recent transactions.
              </p>
            ) : (
              filteredRecent.slice(0, 5).map((tx) => (
                <button
                  key={tx._id}
                  type="button"
                  onClick={() => openEditTransaction(tx)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 hover:bg-white/[0.03] -mx-2 px-2 rounded-xl text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border border-white/[0.07]"
                      style={{
                        backgroundColor: `${getCategoryColor(tx.category)}26`,
                        color: '#E5F7EF',
                      }}
                    >
                      <CategoryIcon category={tx.category} className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F4F6F8] truncate">{tx.title}</p>
                      <p className="text-[11px] text-[#656E78] truncate">
                        {formatShortDate(tx.date)} · {tx.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-semibold shrink-0 ${
                      tx.type === 'income' ? 'text-[#7AE3B6]' : 'text-[#F4F6F8]'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </button>
              ))
            )}
          </div>
        </Panel>
      </div>

      {/* ROW 2: 6-Month Cashflow Chart + Top Spending Arc Gauge */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Panel className="xl:col-span-8 p-5 sm:p-6">
          <div className="mb-1">
            <h2 className="text-lg font-bold text-[#F4F6F8]">6-Month Cashflow Performance</h2>
            <p className="text-xs text-[#98A2AD]">
              Monthly inflow vs outflow through {formatMonthHeading(month)}
            </p>
          </div>

          <CashflowChart data={data?.cashflowTrend || []} currency={currency} loading={loading} />
        </Panel>

        <Panel className="xl:col-span-4 p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-lg font-bold text-[#F4F6F8]">Top Spending</h2>
              <p className="text-xs text-[#98A2AD]">{formatMonthHeading(month)} mix</p>
            </div>
            <Link
              to="/reports"
              className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#D2D8DF]"
              aria-label="Open full reports"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <SpendingArcGauge
            items={data?.categoryBreakdown || []}
            totalExpense={data?.kpis?.monthExpense || 0}
            currency={currency}
          />
        </Panel>
      </div>

      {/* ROW 3: Monthly Budget Pacing | Daily Spending Heatmap + Goals | Smart Insights & Upcoming Bills */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <Panel className="xl:col-span-5 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#F4F6F8]">Monthly Budget Pacing</h2>
              <p className="text-xs text-[#98A2AD]">Live spend vs category ceiling</p>
            </div>
            <Link to="/budgets" className="text-xs font-semibold text-[#7AE3B6] hover:underline">
              Manage
            </Link>
          </div>

          {!loading && data?.budgetProgress?.length === 0 ? (
            <div className="py-8 text-center bento-subpanel">
              <p className="text-sm font-medium text-[#F4F6F8]">No budgets set this month</p>
              <Link
                to="/budgets"
                className="inline-flex mt-3 px-3.5 py-2 rounded-xl bg-[#7AE3B6] text-[#071712] text-xs font-bold"
              >
                Create Budget Cap
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {(data?.budgetProgress || []).slice(0, 5).map((b) => {
                const barColor =
                  b.status === 'exceeded'
                    ? '#F06449'
                    : b.status === 'warning'
                      ? '#F5B041'
                      : '#7AE3B6';
                return (
                  <div key={b._id} className="bento-subpanel p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#F4F6F8] flex items-center gap-2 truncate">
                        <CategoryIcon category={b.category} className="w-3.5 h-3.5 text-[#98A2AD]" />
                        {b.category}
                      </span>
                      <span
                        className="font-mono-num font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: `${barColor}22`, color: barColor }}
                      >
                        {b.percentUsed}%
                      </span>
                    </div>

                    <div className="relative h-2 rounded-full bg-white/[0.07] mt-2.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, b.percentUsed)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-white/40"
                        style={{ left: `${b.alertThreshold}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between mt-2 text-[11px] font-mono-num">
                      <span className="text-[#D2D8DF]">
                        {formatCurrency(b.spent, currency)}{' '}
                        <span className="text-[#656E78]">/ {formatCurrency(b.limitAmount, currency)}</span>
                      </span>
                      <span style={{ color: b.remaining < 0 ? '#F06449' : '#98A2AD' }}>
                        {b.remaining < 0
                          ? `Over ${formatCurrency(Math.abs(b.remaining), currency)}`
                          : `${formatCurrency(b.remaining, currency)} left`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <div className="xl:col-span-4 space-y-5">
          <Panel className="p-5 sm:p-6">
            <div className="mb-3">
              <h2 className="text-lg font-bold text-[#F4F6F8]">Spending Heatmap</h2>
              <p className="text-xs text-[#98A2AD]">
                Daily outflow intensity across {formatMonthHeading(month)}
              </p>
            </div>

            <SpendingHeatmap
              dailySpending={data?.dailySpending || []}
              month={month}
              currency={currency}
            />
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#7AE3B6]" />
                <h2 className="text-base font-bold text-[#F4F6F8]">Savings Milestones</h2>
              </div>
              <Link to="/goals" className="text-xs font-semibold text-[#7AE3B6] hover:underline">
                View Goals
              </Link>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="font-mono-num text-xl font-bold text-[#F4F6F8]">
                {formatCurrency(data?.goalsSummary?.totalSaved || 0, currency)}
              </span>
              <span className="font-mono-num text-xs text-[#98A2AD]">
                of {formatCurrency(data?.goalsSummary?.totalTarget || 0, currency)}
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-white/[0.07] mt-3 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F7B55] to-[#7AE3B6]"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round(
                      ((data?.goalsSummary?.totalSaved || 0) /
                        Math.max(1, data?.goalsSummary?.totalTarget || 1)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between mt-2.5 text-xs text-[#98A2AD]">
              <span>{data?.goalsSummary?.activeCount || 0} active goals tracked</span>
              <span className="font-mono-num font-semibold" style={{ color: healthColor }}>
                Health {data?.health?.score ?? '--'}/100 ({data?.health?.grade || '--'})
              </span>
            </div>
          </Panel>
        </div>

        <div className="xl:col-span-3 space-y-5">
          <Panel className="p-5">
            <div className="flex items-center gap-2 mb-3.5">
              <Sparkles className="w-4 h-4 text-[#7AE3B6]" />
              <h2 className="text-base font-bold text-[#F4F6F8]">Smart Insights</h2>
            </div>

            <div className="space-y-2.5">
              {(data?.health?.insights || []).map((insight, idx) => {
                const iconColor =
                  insight.type === 'positive'
                    ? 'text-[#7AE3B6] bg-[#7AE3B6]/15'
                    : insight.type === 'danger'
                      ? 'text-[#F06449] bg-[#F06449]/15'
                      : 'text-[#F5B041] bg-[#F5B041]/15';
                const Icon = insight.type === 'positive' ? CheckCircle2 : AlertTriangle;
                return (
                  <div key={idx} className="bento-subpanel p-3">
                    <div className="flex items-start gap-2.5">
                      <span className={`p-1.5 rounded-lg shrink-0 ${iconColor}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#F4F6F8] leading-snug">
                          {insight.title}
                        </p>
                        <p className="text-[11px] text-[#98A2AD] mt-1 leading-relaxed">
                          {insight.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#7AE3B6]" />
                <h2 className="text-base font-bold text-[#F4F6F8]">Upcoming Bills</h2>
              </div>
              <Link to="/recurring" className="text-xs font-semibold text-[#7AE3B6] hover:underline">
                All
              </Link>
            </div>

            {!loading && data?.upcomingRecurring?.length === 0 ? (
              <p className="text-xs text-[#656E78] py-3">No active recurring rules.</p>
            ) : (
              <div className="space-y-2.5">
                {(data?.upcomingRecurring || []).slice(0, 3).map((rule) => (
                  <div
                    key={rule._id}
                    className="bento-subpanel p-3 flex items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F4F6F8] truncate">{rule.title}</p>
                      <p className="text-[11px] text-[#98A2AD] mt-0.5 font-mono-num">
                        {rule.daysUntilDue < 0
                          ? `Overdue ${Math.abs(rule.daysUntilDue)}d`
                          : rule.daysUntilDue === 0
                            ? 'Due today'
                            : `In ${rule.daysUntilDue}d`}{' '}
                        · {formatCurrency(rule.amount, currency)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={recordingId === rule._id}
                      onClick={() => handleQuickRecordBill(rule._id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#7AE3B6] text-[#071712] text-[11px] font-bold hover:bg-[#92ECC6] disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      {recordingId === rule._id ? '...' : 'Log'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
