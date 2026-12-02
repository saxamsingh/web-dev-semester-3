import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import SavingsGoal from '../models/SavingsGoal.js';
import RecurringRule from '../models/RecurringRule.js';
import { computeFinancialHealth } from '../utils/healthScore.js';

function monthKeyFromDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function getMonthRange(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return {
    start: new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(y, m, 0, 23, 59, 59, 999)),
  };
}

export async function getDashboardAnalytics(req, res, next) {
  try {
    const now = new Date();
    const targetMonth = /^\d{4}-\d{2}$/.test(req.query.month || '')
      ? req.query.month
      : monthKeyFromDate(now);

    const [tYear, tMonth] = targetMonth.split('-').map(Number);
    const { start: monthStart, end: monthEnd } = getMonthRange(targetMonth);

    const prevDate = new Date(tYear, tMonth - 2, 1);
    const prevMonthKey = monthKeyFromDate(prevDate);
    const { start: prevStart, end: prevEnd } = getMonthRange(prevMonthKey);

    // 6-month window ending at targetMonth
    const sixMonthKeys = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(tYear, tMonth - 1 - i, 1);
      sixMonthKeys.push(monthKeyFromDate(d));
    }
    const trendStart = getMonthRange(sixMonthKeys[0]).start;

    const userId = req.user._id;

    const [
      allTimeAgg,
      currentMonthAgg,
      prevMonthAgg,
      categoryAgg,
      paymentMethodAgg,
      dailySpendAgg,
      trendAgg,
      budgetsRaw,
      goalsRaw,
      recentTransactions,
      upcomingRecurring,
    ] = await Promise.all([
      Transaction.aggregate([
        { $match: { userId } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: monthStart, $lte: monthEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: prevStart, $lte: prevEnd } } },
        { $group: { _id: '$type', total: { $sum: '$amount' } } },
      ]),
      Transaction.aggregate([
        { $match: { userId, type: 'expense', date: { $gte: monthStart, $lte: monthEnd } } },
        { $group: { _id: '$category', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, type: 'expense', date: { $gte: monthStart, $lte: monthEnd } } },
        { $group: { _id: '$paymentMethod', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { amount: -1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, type: 'expense', date: { $gte: monthStart, $lte: monthEnd } } },
        {
          $group: {
            _id: { $dayOfMonth: '$date' },
            amount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Transaction.aggregate([
        { $match: { userId, date: { $gte: trendStart, $lte: monthEnd } } },
        {
          $group: {
            _id: {
              month: { $dateToString: { format: '%Y-%m', date: '$date' } },
              type: '$type',
            },
            total: { $sum: '$amount' },
          },
        },
      ]),
      Budget.find({ userId, month: targetMonth }).sort({ limitAmount: -1 }),
      SavingsGoal.find({ userId }).sort({ deadline: 1 }),
      Transaction.find({ userId }).sort({ date: -1, createdAt: -1 }).limit(7),
      RecurringRule.find({ userId, active: true }).sort({ nextDueDate: 1 }).limit(5),
    ]);

    const totalIncomeAll = allTimeAgg.find((a) => a._id === 'income')?.total || 0;
    const totalExpenseAll = allTimeAgg.find((a) => a._id === 'expense')?.total || 0;
    const netBalance = totalIncomeAll - totalExpenseAll;

    const monthIncome = currentMonthAgg.find((a) => a._id === 'income')?.total || 0;
    const monthExpense = currentMonthAgg.find((a) => a._id === 'expense')?.total || 0;
    const monthTransactionsCount = currentMonthAgg.reduce((s, a) => s + (a.count || 0), 0);

    const prevIncome = prevMonthAgg.find((a) => a._id === 'income')?.total || 0;
    const prevExpense = prevMonthAgg.find((a) => a._id === 'expense')?.total || 0;

    const pctChange = (curr, prev) => {
      if (prev <= 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const categoryBreakdown = categoryAgg.map((row) => ({
      category: row._id,
      amount: row.amount,
      count: row.count,
      share: monthExpense > 0 ? Math.round((row.amount / monthExpense) * 100) : 0,
    }));

    const spendMap = new Map(categoryAgg.map((c) => [c._id, c.amount]));
    const budgetProgress = budgetsRaw.map((b) => {
      const spent = spendMap.get(b.category) || 0;
      const percentUsed = Math.round((spent / b.limitAmount) * 100);
      const status =
        spent > b.limitAmount
          ? 'exceeded'
          : percentUsed >= b.alertThreshold
            ? 'warning'
            : 'on_track';
      return {
        _id: b._id,
        category: b.category,
        limitAmount: b.limitAmount,
        alertThreshold: b.alertThreshold,
        spent,
        remaining: b.limitAmount - spent,
        percentUsed,
        status,
      };
    });

    const trendMap = new Map();
    for (const row of trendAgg) {
      trendMap.set(`${row._id.month}:${row._id.type}`, row.total);
    }

    const cashflowTrend = sixMonthKeys.map((key) => {
      const inc = trendMap.get(`${key}:income`) || 0;
      const exp = trendMap.get(`${key}:expense`) || 0;
      return {
        monthKey: key,
        label: monthLabel(key),
        income: inc,
        expense: exp,
        net: inc - exp,
      };
    });

    const health = computeFinancialHealth({
      income: monthIncome,
      expense: monthExpense,
      prevExpense,
      budgets: budgetProgress,
      goals: goalsRaw,
      topCategories: categoryBreakdown,
    });

    res.json({
      success: true,
      month: targetMonth,
      kpis: {
        netBalance,
        monthIncome,
        monthExpense,
        monthSavings: monthIncome - monthExpense,
        savingsRate: health.savingsRate,
        incomeDeltaPct: pctChange(monthIncome, prevIncome),
        expenseDeltaPct: pctChange(monthExpense, prevExpense),
        monthTransactionsCount,
      },
      health,
      cashflowTrend,
      categoryBreakdown,
      paymentMethodBreakdown: paymentMethodAgg.map((p) => ({
        method: p._id,
        amount: p.amount,
        count: p.count,
      })),
      dailySpending: dailySpendAgg.map((d) => ({
        day: d._id,
        amount: d.amount,
        count: d.count,
      })),
      budgetProgress,
      recentTransactions,
      upcomingRecurring: upcomingRecurring.map((r) => {
        const daysUntilDue = Math.ceil(
          (new Date(r.nextDueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        return { ...r.toObject(), daysUntilDue };
      }),
      goalsSummary: {
        totalTarget: goalsRaw.reduce((s, g) => s + g.targetAmount, 0),
        totalSaved: goalsRaw.reduce((s, g) => s + g.currentAmount, 0),
        activeCount: goalsRaw.filter((g) => g.status === 'active').length,
      },
    });
  } catch (err) {
    next(err);
  }
}
