import Budget from '../models/Budget.js';
import Transaction from '../models/Transaction.js';

function getMonthBounds(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0)),
    end: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
  };
}

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export async function listBudgets(req, res, next) {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '')
      ? req.query.month
      : getCurrentMonthKey();

    const { start, end } = getMonthBounds(month);

    const [budgets, spendByCategory] = await Promise.all([
      Budget.find({ userId: req.user._id, month }).sort({ category: 1 }),
      Transaction.aggregate([
        {
          $match: {
            userId: req.user._id,
            type: 'expense',
            date: { $gte: start, $lte: end },
          },
        },
        {
          $group: {
            _id: '$category',
            spent: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const spendMap = new Map(spendByCategory.map((row) => [row._id, row]));

    const enriched = budgets.map((b) => {
      const spendRow = spendMap.get(b.category);
      const spent = spendRow?.spent || 0;
      const percentUsed = Math.round((spent / b.limitAmount) * 100);
      const remaining = b.limitAmount - spent;
      let status = 'on_track';
      if (spent > b.limitAmount) status = 'exceeded';
      else if (percentUsed >= b.alertThreshold) status = 'warning';

      return {
        _id: b._id,
        category: b.category,
        month: b.month,
        limitAmount: b.limitAmount,
        alertThreshold: b.alertThreshold,
        spent,
        transactionCount: spendRow?.count || 0,
        remaining,
        percentUsed,
        status,
      };
    });

    const totalBudgeted = enriched.reduce((sum, b) => sum + b.limitAmount, 0);
    const totalSpentInBudgets = enriched.reduce((sum, b) => sum + b.spent, 0);

    res.json({
      success: true,
      month,
      budgets: enriched,
      summary: {
        totalBudgeted,
        totalSpent: totalSpentInBudgets,
        totalRemaining: totalBudgeted - totalSpentInBudgets,
        exceededCount: enriched.filter((b) => b.status === 'exceeded').length,
        warningCount: enriched.filter((b) => b.status === 'warning').length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertBudget(req, res, next) {
  try {
    const { category, month, limitAmount, alertThreshold = 80 } = req.body;
    const budget = await Budget.findOneAndUpdate(
      { userId: req.user._id, category: category.trim(), month },
      {
        $set: {
          limitAmount: Number(limitAmount),
          alertThreshold: Number(alertThreshold),
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(201).json({
      success: true,
      message: `Budget saved for ${budget.category}.`,
      budget,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateBudget(req, res, next) {
  try {
    const { limitAmount, alertThreshold } = req.body;
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }

    if (limitAmount !== undefined) budget.limitAmount = Number(limitAmount);
    if (alertThreshold !== undefined) budget.alertThreshold = Number(alertThreshold);
    await budget.save();

    res.json({ success: true, message: 'Budget updated.', budget });
  } catch (err) {
    next(err);
  }
}

export async function deleteBudget(req, res, next) {
  try {
    const deleted = await Budget.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Budget not found.' });
    }
    res.json({ success: true, message: 'Budget removed.' });
  } catch (err) {
    next(err);
  }
}
