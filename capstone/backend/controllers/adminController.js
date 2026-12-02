import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import SavingsGoal from '../models/SavingsGoal.js';

export async function getAdminOverview(req, res, next) {
  try {
    const [
      totalUsers,
      activeUsers,
      totalTransactions,
      totalBudgets,
      totalGoals,
      volumeAgg,
      users,
      defaultCategories,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true }),
      Transaction.countDocuments(),
      Budget.countDocuments(),
      SavingsGoal.countDocuments(),
      Transaction.aggregate([
        { $group: { _id: '$type', volume: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      User.find().select('-password').sort({ createdAt: -1 }).limit(50),
      Category.find({ isDefault: true, userId: null }).sort({ type: 1, name: 1 }),
    ]);

    const txCountsByUser = await Transaction.aggregate([
      { $group: { _id: '$userId', txCount: { $sum: 1 } } },
    ]);
    const countMap = new Map(txCountsByUser.map((r) => [String(r._id), r.txCount]));

    res.json({
      success: true,
      stats: {
        totalUsers,
        activeUsers,
        totalTransactions,
        totalBudgets,
        totalGoals,
        totalIncomeVolume: volumeAgg.find((v) => v._id === 'income')?.volume || 0,
        totalExpenseVolume: volumeAgg.find((v) => v._id === 'expense')?.volume || 0,
      },
      users: users.map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        currency: u.currency,
        isActive: u.isActive,
        createdAt: u.createdAt,
        transactionCount: countMap.get(String(u._id)) || 0,
      })),
      defaultCategories,
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req, res, next) {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account.',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `${user.name} is now ${user.isActive ? 'active' : 'deactivated'}.`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createDefaultCategory(req, res, next) {
  try {
    const { name, type, icon = 'tag', color = '#0E2A25' } = req.body;
    const category = await Category.create({
      name: name.trim(),
      type,
      icon,
      color,
      isDefault: true,
      userId: null,
    });

    res.status(201).json({
      success: true,
      message: `Added global category "${category.name}".`,
      category,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDefaultCategory(req, res, next) {
  try {
    const deleted = await Category.findOneAndDelete({
      _id: req.params.id,
      isDefault: true,
      userId: null,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Default category not found.' });
    }
    res.json({ success: true, message: `Deleted category "${deleted.name}".` });
  } catch (err) {
    next(err);
  }
}
