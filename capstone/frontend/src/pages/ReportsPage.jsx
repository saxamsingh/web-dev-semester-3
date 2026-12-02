import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Printer, Download } from 'lucide-react';
import api, { API_BASE } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  getCurrentMonthKey,
  formatMonthHeading,
  shiftMonthKey,
} from '../lib/format';
import { getCategoryColor } from '../components/CategoryIcon';
import Panel from '../components/Panel';
import CashflowChart from '../components/CashflowChart';

export default function ReportsPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const currency = user?.currency || 'INR';

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/analytics/summary?month=${month}`);
      setData(res.data);
    } catch (err) {
      pushToast(err.message || 'Could not load monthly report.', 'error');
    } finally {
      setLoading(false);
    }
  }, [month, pushToast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleDownloadCsv = async () => {
    try {
      const token = localStorage.getItem('monetra_token');
      const res = await fetch(`${API_BASE}/transactions/export/csv?month=${month}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `monetra-statement-${month}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast(`Downloaded ${formatMonthHeading(month)} statement CSV.`);
    } catch {
      pushToast('Statement export failed.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8] whitespace-nowrap">
            Analytics &amp; Monthly Statement
          </h1>
          <p className="text-sm text-[#98A2AD] mt-0.5">
            Financial health breakdown, payment channel distribution, and printable statements.
          </p>
        </div>

        <div className="no-print flex items-center gap-2.5 flex-wrap lg:flex-nowrap shrink-0">
          <div className="inline-flex items-center bg-[#13151A] border border-white/[0.08] rounded-full p-1 shrink-0">
            <button
              type="button"
              onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
              className="p-1.5 rounded-full text-[#98A2AD] hover:bg-white/[0.08] hover:text-white cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3.5 text-xs font-semibold text-[#F4F6F8] min-w-[132px] text-center whitespace-nowrap">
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

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#13151A] border border-white/12 text-xs font-semibold text-[#F4F6F8] hover:bg-white/[0.08] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#7AE3B6] text-[#071712] text-xs font-bold hover:bg-[#92ECC6] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Print Statement
          </button>
        </div>
      </div>

      {loading || !data ? (
        <div className="bento-panel p-12 animate-pulse h-80" />
      ) : (
        <>
          <Panel className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
              <div>
                <h2 className="text-xl font-bold text-[#F4F6F8]">
                  Monetra Statement · {formatMonthHeading(month)}
                </h2>
                <p className="text-xs text-[#98A2AD] mt-0.5">
                  Account Holder: {user?.name} ({user?.email}) · Currency: {currency}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#98A2AD]">Financial Health Score</p>
                <p className="font-mono-num text-2xl font-bold text-[#F4F6F8]">
                  {data.health.score} / 100{' '}
                  <span className="text-sm font-sans font-semibold text-[#7AE3B6]">
                    ({data.health.grade})
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-5">
              {[
                {
                  label: 'Savings Discipline',
                  score: data.health.pillars.savings.score,
                  max: data.health.pillars.savings.max,
                  note: `${data.kpis.savingsRate}% of monthly income retained`,
                },
                {
                  label: 'Budget Adherence',
                  score: data.health.pillars.budgets.score,
                  max: data.health.pillars.budgets.max,
                  note: `${data.health.counts.overBudgetCount} category cap(s) exceeded`,
                },
                {
                  label: 'Goal Momentum',
                  score: data.health.pillars.goals.score,
                  max: data.health.pillars.goals.max,
                  note: `${data.goalsSummary.activeCount} active savings milestone(s)`,
                },
              ].map((pillar) => {
                const pct = Math.round((pillar.score / pillar.max) * 100);
                return (
                  <div key={pillar.label} className="bento-subpanel p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F4F6F8]">{pillar.label}</span>
                      <span className="font-mono-num font-bold text-[#7AE3B6]">
                        {pillar.score}/{pillar.max} pts
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.08] mt-2.5 overflow-hidden">
                      <div className="h-full rounded-full bg-[#7AE3B6]" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-xs text-[#98A2AD] mt-2">{pillar.note}</p>
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <Panel className="xl:col-span-7 p-6">
              <h2 className="text-lg font-bold text-[#F4F6F8]">6-Month Income vs Expense</h2>
              <p className="text-xs text-[#98A2AD] mb-3">Side-by-side cashflow comparison</p>
              <CashflowChart
                data={data.cashflowTrend}
                currency={currency}
                defaultMode="bars"
              />
            </Panel>

            <Panel className="xl:col-span-5 p-6">
              <h2 className="text-lg font-bold text-[#F4F6F8]">Outflow by Payment Channel</h2>
              <p className="text-xs text-[#98A2AD] mb-4">
                Where expenses originated in {formatMonthHeading(month)}
              </p>

              {data.paymentMethodBreakdown.length === 0 ? (
                <p className="text-xs text-[#656E78] py-10 text-center">No expense data this month.</p>
              ) : (
                <div className="space-y-4">
                  {data.paymentMethodBreakdown.map((pm) => {
                    const share =
                      data.kpis.monthExpense > 0
                        ? Math.round((pm.amount / data.kpis.monthExpense) * 100)
                        : 0;
                    return (
                      <div key={pm.method}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-[#F4F6F8]">
                            {pm.method}{' '}
                            <span className="font-normal text-[#656E78]">({pm.count})</span>
                          </span>
                          <span className="font-mono-num font-semibold text-[#F4F6F8]">
                            {formatCurrency(pm.amount, currency)} · {share}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/[0.07] overflow-hidden">
                          <div className="h-full rounded-full bg-[#7AE3B6]" style={{ width: `${share}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>

          <Panel>
            <div className="px-6 py-4 border-b border-white/[0.07]">
              <h2 className="text-lg font-bold text-[#F4F6F8]">Category Expense Schedule</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-[#0D0F13] border-b border-white/[0.07] text-xs font-semibold text-[#98A2AD]">
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-4 text-right">Transactions</th>
                    <th className="py-3 px-4 text-right">Share of Spend</th>
                    <th className="py-3 px-6 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {data.categoryBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-[#656E78]">
                        No expenses recorded in {formatMonthHeading(month)}.
                      </td>
                    </tr>
                  ) : (
                    data.categoryBreakdown.map((row) => (
                      <tr key={row.category} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-6 font-medium text-[#F4F6F8] flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: getCategoryColor(row.category) }}
                          />
                          {row.category}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#98A2AD]">
                          {row.count}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-[#98A2AD]">
                          {row.share}%
                        </td>
                        <td className="py-3 px-6 text-right font-mono-num font-semibold text-[#F4F6F8]">
                          {formatCurrency(row.amount, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
