import RecurringRule from '../models/RecurringRule.js';
import Transaction from '../models/Transaction.js';

function advanceDueDate(date, frequency) {
  const next = new Date(date);
  if (frequency === 'weekly') {
    next.setDate(next.getDate() + 7);
  } else if (frequency === 'yearly') {
    next.setFullYear(next.getFullYear() + 1);
  } else {
    next.setMonth(next.getMonth() + 1);
  }
  return next;
}

export async function listRecurring(req, res, next) {
  try {
    const rules = await RecurringRule.find({ userId: req.user._id }).sort({
      active: -1,
      nextDueDate: 1,
    });

    const now = new Date();
    const enriched = rules.map((r) => {
      const obj = r.toObject();
      const diffMs = new Date(obj.nextDueDate).getTime() - now.getTime();
      const daysUntilDue = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      return {
        ...obj,
        daysUntilDue,
        isOverdue: obj.active && daysUntilDue < 0,
      };
    });

    const monthlyExpenseCommitment = enriched
      .filter((r) => r.active && r.type === 'expense')
      .reduce((sum, r) => {
        if (r.frequency === 'weekly') return sum + r.amount * 4.33;
        if (r.frequency === 'yearly') return sum + r.amount / 12;
        return sum + r.amount;
      }, 0);

    const monthlyIncomeExpected = enriched
      .filter((r) => r.active && r.type === 'income')
      .reduce((sum, r) => {
        if (r.frequency === 'weekly') return sum + r.amount * 4.33;
        if (r.frequency === 'yearly') return sum + r.amount / 12;
        return sum + r.amount;
      }, 0);

    res.json({
      success: true,
      rules: enriched,
      summary: {
        monthlyExpenseCommitment: Math.round(monthlyExpenseCommitment),
        monthlyIncomeExpected: Math.round(monthlyIncomeExpected),
        activeCount: enriched.filter((r) => r.active).length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createRecurring(req, res, next) {
  try {
    const {
      title,
      amount,
      type,
      category,
      paymentMethod = 'Bank Transfer',
      frequency = 'monthly',
      nextDueDate,
    } = req.body;

    const rule = await RecurringRule.create({
      userId: req.user._id,
      title,
      amount: Number(amount),
      type,
      category,
      paymentMethod,
      frequency,
      nextDueDate: new Date(nextDueDate),
    });

    res.status(201).json({
      success: true,
      message: 'Recurring schedule saved.',
      rule,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateRecurring(req, res, next) {
  try {
    const rule = await RecurringRule.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Recurring schedule not found.' });
    }

    const fields = ['title', 'amount', 'type', 'category', 'paymentMethod', 'frequency', 'active'];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        rule[f] = f === 'amount' ? Number(req.body[f]) : req.body[f];
      }
    }
    if (req.body.nextDueDate !== undefined) {
      rule.nextDueDate = new Date(req.body.nextDueDate);
    }

    await rule.save();
    res.json({ success: true, message: 'Recurring schedule updated.', rule });
  } catch (err) {
    next(err);
  }
}

export async function recordRecurringNow(req, res, next) {
  try {
    const rule = await RecurringRule.findOne({ _id: req.params.id, userId: req.user._id });
    if (!rule) {
      return res.status(404).json({ success: false, message: 'Recurring schedule not found.' });
    }

    const transaction = await Transaction.create({
      userId: req.user._id,
      title: rule.title,
      amount: rule.amount,
      type: rule.type,
      category: rule.category,
      paymentMethod: rule.paymentMethod,
      date: new Date(),
      notes: `Auto-recorded from ${rule.frequency} recurring schedule`,
      recurringRuleId: rule._id,
    });

    rule.lastLoggedDate = new Date();
    rule.nextDueDate = advanceDueDate(rule.nextDueDate, rule.frequency);
    await rule.save();

    res.status(201).json({
      success: true,
      message: `Recorded "${rule.title}" and advanced next due date.`,
      transaction,
      rule,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteRecurring(req, res, next) {
  try {
    const deleted = await RecurringRule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Recurring schedule not found.' });
    }
    res.json({ success: true, message: 'Recurring schedule deleted.' });
  } catch (err) {
    next(err);
  }
}
