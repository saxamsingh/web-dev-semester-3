import User from '../models/User.js';
import Category from '../models/Category.js';
import { signToken } from '../middleware/auth.js';
import { DEMO_USER_EMAIL, DEMO_ADMIN_EMAIL, seedDemoDatabase } from '../utils/seedData.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    currency: user.currency,
    monthlyIncomeTarget: user.monthlyIncomeTarget,
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, currency = 'INR', monthlyIncomeTarget = 60000 } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Try signing in instead.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      currency,
      monthlyIncomeTarget,
      role: 'user',
    });

    const token = signToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently disabled. Contact an administrator.',
      });
    }

    const token = signToken(user._id, user.role);

    res.json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function demoLogin(req, res, next) {
  try {
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    await seedDemoDatabase({ forceReset: false });

    const email = role === 'admin' ? DEMO_ADMIN_EMAIL : DEMO_USER_EMAIL;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(500).json({
        success: false,
        message: 'Demo account is unavailable.',
      });
    }

    const token = signToken(user._id, user.role);
    res.json({
      success: true,
      message: `Signed in as demo ${role}.`,
      token,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export async function getMe(req, res, next) {
  try {
    const categories = await Category.find({
      $or: [{ isDefault: true, userId: null }, { userId: req.user._id }],
    }).sort({ type: 1, name: 1 });

    res.json({
      success: true,
      user: sanitizeUser(req.user),
      categories,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, currency, monthlyIncomeTarget } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (currency !== undefined) updates.currency = currency;
    if (monthlyIncomeTarget !== undefined) updates.monthlyIncomeTarget = Number(monthlyIncomeTarget);

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Profile preferences saved.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function updatePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function createCustomCategory(req, res, next) {
  try {
    const { name, type, icon = 'tag', color = '#0E2A25' } = req.body;
    const category = await Category.create({
      name: name.trim(),
      type,
      icon,
      color,
      isDefault: false,
      userId: req.user._id,
    });
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
}
