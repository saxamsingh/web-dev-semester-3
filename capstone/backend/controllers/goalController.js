import SavingsGoal from '../models/SavingsGoal.js';
import Transaction from '../models/Transaction.js';

function enrichGoal(goal) {
  const obj = goal.toObject();
  const remaining = Math.max(0, obj.targetAmount - obj.currentAmount);
  const percent = Math.min(100, Math.round((obj.currentAmount / Math.max(1, obj.targetAmount)) * 100));
  const now = new Date();
  const deadlineDate = new Date(obj.deadline);
  const msLeft = deadlineDate.getTime() - now.getTime();
  const daysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
  const monthsRemaining = Math.max(1, Math.ceil(daysRemaining / 30));
  const monthlyNeeded = remaining > 0 ? Math.ceil(remaining / monthsRemaining) : 0;

  return {
    ...obj,
    remaining,
    percent,
    daysRemaining,
    monthlyNeeded,
  };
}

export async function listGoals(req, res, next) {
  try {
    const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ status: 1, deadline: 1 });
    const enriched = goals.map(enrichGoal);
    const totalTarget = enriched.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = enriched.reduce((s, g) => s + g.currentAmount, 0);

    res.json({
      success: true,
      goals: enriched,
      summary: {
        totalTarget,
        totalSaved,
        overallPercent: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
        activeCount: enriched.filter((g) => g.status === 'active').length,
        completedCount: enriched.filter((g) => g.status === 'completed').length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createGoal(req, res, next) {
  try {
    const { name, targetAmount, currentAmount = 0, deadline, icon = 'target', color = '#0F7B55' } =
      req.body;
    const status = Number(currentAmount) >= Number(targetAmount) ? 'completed' : 'active';

    const goal = await SavingsGoal.create({
      userId: req.user._id,
      name,
      targetAmount: Number(targetAmount),
      currentAmount: Number(currentAmount),
      deadline: new Date(deadline),
      icon,
      color,
      status,
      contributions:
        Number(currentAmount) > 0
          ? [{ amount: Number(currentAmount), note: 'Initial deposit', date: new Date() }]
          : [],
    });

    res.status(201).json({
      success: true,
      message: 'Savings goal created.',
      goal: enrichGoal(goal),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }

    const { name, targetAmount, deadline, icon, color } = req.body;
    if (name !== undefined) goal.name = name;
    if (targetAmount !== undefined) goal.targetAmount = Number(targetAmount);
    if (deadline !== undefined) goal.deadline = new Date(deadline);
    if (icon !== undefined) goal.icon = icon;
    if (color !== undefined) goal.color = color;
    goal.status = goal.currentAmount >= goal.targetAmount ? 'completed' : 'active';

    await goal.save();
    res.json({ success: true, message: 'Savings goal updated.', goal: enrichGoal(goal) });
  } catch (err) {
    next(err);
  }
}

export async function contributeToGoal(req, res, next) {
  try {
    const { amount, note = '', logAsTransaction = false } = req.body;
    const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });
    if (!goal) {
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }

    const numericAmount = Number(amount);
    goal.currentAmount += numericAmount;
    goal.contributions.unshift({
      amount: numericAmount,
      note: note.trim() || 'Goal contribution',
      date: new Date(),
    });
    if (goal.currentAmount >= goal.targetAmount) {
      goal.status = 'completed';
    }
    await goal.save();

    let createdTransaction = null;
    if (logAsTransaction) {
      createdTransaction = await Transaction.create({
        userId: req.user._id,
        title: `Savings Transfer: ${goal.name}`,
        amount: numericAmount,
        type: 'expense',
        category: 'Investments',
        date: new Date(),
        paymentMethod: 'Bank Transfer',
        notes: note.trim() || `Contribution toward ${goal.name}`,
      });
    }

    res.json({
      success: true,
      message: `Added ${numericAmount} to "${goal.name}".`,
      goal: enrichGoal(goal),
      transaction: createdTransaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteGoal(req, res, next) {
  try {
    const deleted = await SavingsGoal.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Savings goal not found.' });
    }
    res.json({ success: true, message: 'Savings goal deleted.' });
  } catch (err) {
    next(err);
  }
}
