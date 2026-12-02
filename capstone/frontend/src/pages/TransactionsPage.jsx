import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Search,
  Download,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import api, { API_BASE } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatShortDate } from '../lib/format';
import CategoryIcon, { getCategoryColor } from '../components/CategoryIcon';
import ConfirmDialog from '../components/ConfirmDialog';
import Panel from '../components/Panel';

export default function TransactionsPage() {
  const { user, categories } = useAuth();
  const { pushToast } = useToast();
  const { openNewTransaction, openEditTransaction, refreshVersion, triggerRefresh } =
    useOutletContext();

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [summary, setSummary] = useState({ income: 0, expense: 0, net: 0 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [type, setType] = useState('all');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const currency = user?.currency || 'INR';

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      params.set('sort', sort);
      if (search.trim()) params.set('search', search.trim());
      if (type !== 'all') params.set('type', type);
      if (category !== 'all') params.set('category', category);
      if (month) params.set('month', month);

      const { data } = await api.get(`/transactions?${params.toString()}`);
      setTransactions(data.transactions);
      setPagination(data.pagination);
      setSummary(data.summary);
    } catch (err) {
      pushToast(err.message || 'Could not load transactions.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, type, category, month, pushToast]);

  useEffect(() => {
    const timer = setTimeout(fetchTransactions, 180);
    return () => clearTimeout(timer);
  }, [fetchTransactions, refreshVersion]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/transactions/${deleteTarget._id}`);
      pushToast('Transaction deleted.');
      setDeleteTarget(null);
      triggerRefresh();
    } catch (err) {
      pushToast(err.message || 'Failed to delete transaction.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (type !== 'all') params.set('type', type);
      if (category !== 'all') params.set('category', category);
      if (month) params.set('month', month);

      const token = localStorage.getItem('monetra_token');
      const res = await fetch(`${API_BASE}/transactions/export/csv?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `monetra-ledger-${month || 'all'}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      pushToast('CSV ledger downloaded.');
    } catch {
      pushToast('Could not export CSV.', 'error');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setType('all');
    setCategory('all');
    setMonth('');
    setSort('date_desc');
    setPage(1);
  };

  const uniqueCategoryNames = [...new Set(categories.map((c) => c.name))].sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4F6F8]">Transactions Ledger</h1>
          <p className="text-sm text-[#98A2AD] mt-0.5">
            Search, filter, update, and export every recorded income and expense entry.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#13151A] border border-white/12 text-xs font-semibold text-[#F4F6F8] hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openNewTransaction}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#7AE3B6] text-[#071712] text-xs font-bold hover:bg-[#92ECC6] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Entry
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <Panel className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#656E78] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description, category, or notes..."
              className="dark-input w-full h-10 pl-10 pr-3.5 text-sm"
            />
          </div>

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by type"
            className="dark-input h-10 px-3 text-sm whitespace-nowrap"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="dark-input h-10 px-3 text-sm whitespace-nowrap"
          >
            <option value="all">All Categories</option>
            {uniqueCategoryNames.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by month"
            className="dark-input h-10 font-mono-num px-3 text-sm"
          />

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort transactions"
            className="dark-input h-10 px-3 text-sm whitespace-nowrap"
          >
            <option value="date_desc">Newest first</option>
            <option value="date_asc">Oldest first</option>
            <option value="amount_desc">Highest amount</option>
            <option value="amount_asc">Lowest amount</option>
          </select>

          {(search || type !== 'all' || category !== 'all' || month) && (
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-white/12 text-[#98A2AD] hover:bg-white/[0.06] hover:text-white cursor-pointer shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 pt-2.5 border-t border-white/[0.06] text-xs">
          <span className="text-[#98A2AD]">
            Showing <strong className="font-mono-num text-[#F4F6F8]">{pagination.total}</strong>{' '}
            {pagination.total === 1 ? 'entry' : 'entries'}
          </span>
          <span className="text-[#98A2AD]">
            Inflow:{' '}
            <strong className="font-mono-num text-[#7AE3B6]">
              {formatCurrency(summary.income, currency)}
            </strong>
          </span>
          <span className="text-[#98A2AD]">
            Outflow:{' '}
            <strong className="font-mono-num text-[#F06449]">
              {formatCurrency(summary.expense, currency)}
            </strong>
          </span>
          <span className="text-[#98A2AD]">
            Net:{' '}
            <strong className="font-mono-num text-[#F4F6F8]">
              {formatCurrency(summary.net, currency, { signed: true })}
            </strong>
          </span>
        </div>
      </Panel>

      {/* Responsive Ledger Table */}
      <Panel delay={0.06}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0D0F13] border-b border-white/[0.07] text-xs font-semibold text-[#98A2AD]">
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Method</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-sm">
              {loading ? (
                [1, 2, 3, 4, 5].map((i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="py-4 px-5">
                      <div className="h-4 bg-white/[0.05] rounded w-full" />
                    </td>
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 px-5 text-center">
                    <p className="text-sm font-semibold text-[#F4F6F8]">No matching transactions</p>
                    <p className="text-xs text-[#98A2AD] mt-1">
                      Adjust your active filters or record a new transaction.
                    </p>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 px-5 font-mono-num text-xs text-[#98A2AD] whitespace-nowrap">
                      {formatShortDate(tx.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#F4F6F8]">{tx.title}</p>
                      {tx.notes && (
                        <p className="text-xs text-[#656E78] truncate max-w-xs mt-0.5">{tx.notes}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-white/[0.08]"
                        style={{
                          backgroundColor: `${getCategoryColor(tx.category)}26`,
                          color: '#E5F7EF',
                        }}
                      >
                        <CategoryIcon category={tx.category} className="w-3.5 h-3.5" />
                        {tx.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#98A2AD] whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono-num font-semibold whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#7AE3B6]' : 'text-[#F4F6F8]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTransaction(tx)}
                          className="p-1.5 rounded-lg text-[#98A2AD] hover:bg-white/[0.08] hover:text-white cursor-pointer"
                          aria-label={`Edit ${tx.title}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(tx)}
                          className="p-1.5 rounded-lg text-[#98A2AD] hover:bg-[#F06449]/15 hover:text-[#F06449] cursor-pointer"
                          aria-label={`Delete ${tx.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="px-5 py-3.5 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#98A2AD]">
            <span>
              Page <strong className="font-mono-num text-[#F4F6F8]">{pagination.page}</strong> of{' '}
              <strong className="font-mono-num text-[#F4F6F8]">{pagination.pages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/12 bg-[#0D0F13] disabled:opacity-40 hover:bg-white/[0.06] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/12 bg-[#0D0F13] disabled:opacity-40 hover:bg-white/[0.06] cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete transaction?"
        message={
          deleteTarget
            ? `Permanently remove "${deleteTarget.title}" (${formatCurrency(
                deleteTarget.amount,
                currency
              )}) from your ledger?`
            : ''
        }
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
