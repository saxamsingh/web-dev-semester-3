import User from '../models/User.js';
import Category from '../models/Category.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import SavingsGoal from '../models/SavingsGoal.js';
import RecurringRule from '../models/RecurringRule.js';

export const DEFAULT_CATEGORIES = [
  // Income
  { name: 'Salary', type: 'income', icon: 'briefcase', color: '#0F7B55' },
  { name: 'Freelance', type: 'income', icon: 'laptop', color: '#1B6B93' },
  { name: 'Investments', type: 'income', icon: 'trending-up', color: '#2B7A78' },
  { name: 'Cashback & Refunds', type: 'income', icon: 'gift', color: '#4E8C6E' },
  // Expense
  { name: 'Housing & Rent', type: 'expense', icon: 'home', color: '#0E2A25' },
  { name: 'Groceries', type: 'expense', icon: 'shopping-basket', color: '#2D6A4F' },
  { name: 'Dining & Coffee', type: 'expense', icon: 'utensils', color: '#C8432B' },
  { name: 'Transport & Fuel', type: 'expense', icon: 'car', color: '#3A5A8C' },
  { name: 'Utilities & Internet', type: 'expense', icon: 'zap', color: '#B86E0B' },
  { name: 'Subscriptions', type: 'expense', icon: 'repeat', color: '#6B4E9B' },
  { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#A64B63' },
  { name: 'Health & Fitness', type: 'expense', icon: 'heart-pulse', color: '#16796F' },
  { name: 'Education', type: 'expense', icon: 'graduation-cap', color: '#3F6280' },
  { name: 'Travel', type: 'expense', icon: 'plane', color: '#8C5A2B' },
];

export const DEMO_USER_EMAIL = 'aarav@monetra.app';
export const DEMO_ADMIN_EMAIL = 'admin@monetra.app';

function formatMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function daysAgo(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - days);
  return d;
}

function monthsAgoDate(baseDate, monthsBack, dayOfMonth) {
  const target = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() - monthsBack, 1, 12, 0, 0));
  const maxDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(dayOfMonth, maxDay));
  return target;
}

export async function ensureDefaultCategories() {
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { name: cat.name, type: cat.type, userId: null },
      { $setOnInsert: { ...cat, isDefault: true, userId: null } },
      { upsert: true }
    );
  }
}

export async function seedDemoDatabase({ forceReset = false } = {}) {
  await ensureDefaultCategories();

  const existingDemo = await User.findOne({ email: DEMO_USER_EMAIL });
  if (existingDemo && !forceReset) {
    return { seeded: false, demoEmail: DEMO_USER_EMAIL, adminEmail: DEMO_ADMIN_EMAIL };
  }

  if (forceReset) {
    const demoUsers = await User.find({ email: { $in: [DEMO_USER_EMAIL, DEMO_ADMIN_EMAIL] } });
    const ids = demoUsers.map((u) => u._id);
    if (ids.length) {
      await Promise.all([
        Transaction.deleteMany({ userId: { $in: ids } }),
        Budget.deleteMany({ userId: { $in: ids } }),
        SavingsGoal.deleteMany({ userId: { $in: ids } }),
        RecurringRule.deleteMany({ userId: { $in: ids } }),
        User.deleteMany({ _id: { $in: ids } }),
      ]);
    }
  }

  const demoUser = await User.create({
    name: 'Aarav Sharma',
    email: DEMO_USER_EMAIL,
    password: 'password123',
    role: 'user',
    currency: 'INR',
    monthlyIncomeTarget: 95000,
  });

  await User.create({
    name: 'Meera Nair',
    email: DEMO_ADMIN_EMAIL,
    password: 'password123',
    role: 'admin',
    currency: 'INR',
    monthlyIncomeTarget: 120000,
  });

  const now = new Date();
  const transactions = [];

  // Build 6 realistic months of history (monthsBack = 5 down to 0)
  const monthlyBlueprint = [
    { back: 5, salary: 84000, freelance: 12000, groceries: 7200, dining: 5100, transport: 3400, shopping: 6400, health: 2200 },
    { back: 4, salary: 84000, freelance: 9500, groceries: 7800, dining: 4800, transport: 3100, shopping: 4200, health: 1800 },
    { back: 3, salary: 88000, freelance: 16500, groceries: 8100, dining: 6300, transport: 3900, shopping: 8900, health: 2600 },
    { back: 2, salary: 88000, freelance: 11000, groceries: 7500, dining: 5400, transport: 3500, shopping: 3600, health: 1900 },
    { back: 1, salary: 92000, freelance: 14000, groceries: 8400, dining: 6100, transport: 4100, shopping: 5200, health: 2400 },
  ];

  for (const m of monthlyBlueprint) {
    transactions.push(
      {
        userId: demoUser._id,
        title: 'Monthly Product Engineering Salary',
        amount: m.salary,
        type: 'income',
        category: 'Salary',
        date: monthsAgoDate(now, m.back, 1),
        paymentMethod: 'Bank Transfer',
        notes: 'Direct payroll credit',
      },
      {
        userId: demoUser._id,
        title: 'UI Consulting Sprint',
        amount: m.freelance,
        type: 'income',
        category: 'Freelance',
        date: monthsAgoDate(now, m.back, 14),
        paymentMethod: 'Bank Transfer',
        notes: 'Weekend freelance milestone',
      },
      {
        userId: demoUser._id,
        title: 'Apartment Rent - Indiranagar',
        amount: 22000,
        type: 'expense',
        category: 'Housing & Rent',
        date: monthsAgoDate(now, m.back, 3),
        paymentMethod: 'Bank Transfer',
        notes: 'Monthly lease payment',
      },
      {
        userId: demoUser._id,
        title: 'Monthly Groceries & Fresh Produce',
        amount: m.groceries,
        type: 'expense',
        category: 'Groceries',
        date: monthsAgoDate(now, m.back, 7),
        paymentMethod: 'UPI',
      },
      {
        userId: demoUser._id,
        title: 'Cafes & Weekend Dinners',
        amount: m.dining,
        type: 'expense',
        category: 'Dining & Coffee',
        date: monthsAgoDate(now, m.back, 12),
        paymentMethod: 'Credit Card',
      },
      {
        userId: demoUser._id,
        title: 'Metro Pass & Cab Commutes',
        amount: m.transport,
        type: 'expense',
        category: 'Transport & Fuel',
        date: monthsAgoDate(now, m.back, 16),
        paymentMethod: 'UPI',
      },
      {
        userId: demoUser._id,
        title: 'Electricity, Fiber & Mobile Plan',
        amount: 3450,
        type: 'expense',
        category: 'Utilities & Internet',
        date: monthsAgoDate(now, m.back, 10),
        paymentMethod: 'UPI',
      },
      {
        userId: demoUser._id,
        title: 'Apparel & Home Essentials',
        amount: m.shopping,
        type: 'expense',
        category: 'Shopping',
        date: monthsAgoDate(now, m.back, 19),
        paymentMethod: 'Credit Card',
      },
      {
        userId: demoUser._id,
        title: 'Gym Membership & Pharmacy',
        amount: m.health,
        type: 'expense',
        category: 'Health & Fitness',
        date: monthsAgoDate(now, m.back, 22),
        paymentMethod: 'Debit Card',
      },
      {
        userId: demoUser._id,
        title: 'Cloud Storage, Spotify & Netflix',
        amount: 1699,
        type: 'expense',
        category: 'Subscriptions',
        date: monthsAgoDate(now, m.back, 24),
        paymentMethod: 'Credit Card',
      }
    );
  }

  // Current month detailed transactions (09:00 UTC keeps newly added today entries on top)
  const safeDay = (day) => {
    const clamped = Math.min(day, Math.max(1, now.getUTCDate()));
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), clamped, 9, 0, 0));
  };
  const currentMonthStart = safeDay(1);

  transactions.push(
    {
      userId: demoUser._id,
      title: 'Monthly Product Engineering Salary',
      amount: 92000,
      type: 'income',
      category: 'Salary',
      date: currentMonthStart,
      paymentMethod: 'Bank Transfer',
      notes: 'Monthly payroll deposit',
    },
    {
      userId: demoUser._id,
      title: 'Design System Audit Retainer',
      amount: 15500,
      type: 'income',
      category: 'Freelance',
      date: safeDay(11),
      paymentMethod: 'Bank Transfer',
      notes: 'Client invoice #INV-204',
    },
    {
      userId: demoUser._id,
      title: 'Index Fund Dividend Payout',
      amount: 2450,
      type: 'income',
      category: 'Investments',
      date: safeDay(16),
      paymentMethod: 'Bank Transfer',
    },
    {
      userId: demoUser._id,
      title: 'Apartment Rent - Indiranagar',
      amount: 22000,
      type: 'expense',
      category: 'Housing & Rent',
      date: safeDay(2),
      paymentMethod: 'Bank Transfer',
      notes: 'Monthly apartment rent',
    },
    {
      userId: demoUser._id,
      title: 'BigBasket Weekly Groceries',
      amount: 4650,
      type: 'expense',
      category: 'Groceries',
      date: safeDay(5),
      paymentMethod: 'UPI',
    },
    {
      userId: demoUser._id,
      title: 'Third Wave Coffee & Team Lunch',
      amount: 2180,
      type: 'expense',
      category: 'Dining & Coffee',
      date: safeDay(8),
      paymentMethod: 'Credit Card',
    },
    {
      userId: demoUser._id,
      title: 'BESCOM Electricity & ACT Fiber',
      amount: 3580,
      type: 'expense',
      category: 'Utilities & Internet',
      date: safeDay(9),
      paymentMethod: 'UPI',
    },
    {
      userId: demoUser._id,
      title: 'Fresh Market & Organic Pantry',
      amount: 3120,
      type: 'expense',
      category: 'Groceries',
      date: safeDay(14),
      paymentMethod: 'UPI',
    },
    {
      userId: demoUser._id,
      title: 'Weekend Dinner with Friends',
      amount: 3850,
      type: 'expense',
      category: 'Dining & Coffee',
      date: safeDay(17),
      paymentMethod: 'Credit Card',
      notes: 'Split bill at Koramangala bistro',
    },
    {
      userId: demoUser._id,
      title: 'Uber Airport & Metro Recharge',
      amount: 2740,
      type: 'expense',
      category: 'Transport & Fuel',
      date: safeDay(18),
      paymentMethod: 'UPI',
    },
    {
      userId: demoUser._id,
      title: 'Mechanical Keyboard Keycaps & Desk Lamp',
      amount: 5490,
      type: 'expense',
      category: 'Shopping',
      date: safeDay(20),
      paymentMethod: 'Credit Card',
    },
    {
      userId: demoUser._id,
      title: 'Cult.fit Monthly Pass',
      amount: 2100,
      type: 'expense',
      category: 'Health & Fitness',
      date: safeDay(21),
      paymentMethod: 'Debit Card',
    },
    {
      userId: demoUser._id,
      title: 'Netflix, Spotify & iCloud+',
      amount: 1699,
      type: 'expense',
      category: 'Subscriptions',
      date: safeDay(23),
      paymentMethod: 'Credit Card',
    },
    {
      userId: demoUser._id,
      title: 'System Design Course Book',
      amount: 1890,
      type: 'expense',
      category: 'Education',
      date: safeDay(25),
      paymentMethod: 'UPI',
    }
  );

  await Transaction.insertMany(transactions);

  // Current month budgets (deliberately showing healthy, warning 80%+, and over-budget states!)
  const currentMonthKey = formatMonthKey(now);
  await Budget.insertMany([
    { userId: demoUser._id, category: 'Housing & Rent', month: currentMonthKey, limitAmount: 22500, alertThreshold: 90 },
    { userId: demoUser._id, category: 'Groceries', month: currentMonthKey, limitAmount: 9500, alertThreshold: 80 },
    { userId: demoUser._id, category: 'Dining & Coffee', month: currentMonthKey, limitAmount: 5500, alertThreshold: 80 }, // Over budget! (6030 / 5500)
    { userId: demoUser._id, category: 'Shopping', month: currentMonthKey, limitAmount: 6000, alertThreshold: 80 }, // Warning! (5490 / 6000 = 92%)
    { userId: demoUser._id, category: 'Transport & Fuel', month: currentMonthKey, limitAmount: 4500, alertThreshold: 80 },
    { userId: demoUser._id, category: 'Utilities & Internet', month: currentMonthKey, limitAmount: 4200, alertThreshold: 85 },
  ]);

  // Extra Feature #1: Savings Goals
  await SavingsGoal.insertMany([
    {
      userId: demoUser._id,
      name: '6-Month Emergency Fund',
      targetAmount: 300000,
      currentAmount: 215000,
      deadline: new Date(now.getFullYear() + 1, 5, 30),
      icon: 'shield',
      color: '#0F7B55',
      contributions: [
        { amount: 25000, note: 'October surplus transfer', date: daysAgo(now, 32) },
        { amount: 20000, note: 'November savings auto-sweep', date: daysAgo(now, 5) },
      ],
    },
    {
      userId: demoUser._id,
      name: 'MacBook Pro Upgrade',
      targetAmount: 165000,
      currentAmount: 112000,
      deadline: new Date(now.getFullYear() + 1, 2, 15),
      icon: 'laptop',
      color: '#1B6B93',
      contributions: [
        { amount: 15000, note: 'Freelance sprint payout', date: daysAgo(now, 14) },
      ],
    },
    {
      userId: demoUser._id,
      name: 'Japan Autumn Trip',
      targetAmount: 180000,
      currentAmount: 64000,
      deadline: new Date(now.getFullYear() + 1, 9, 10),
      icon: 'plane',
      color: '#B86E0B',
      contributions: [
        { amount: 12000, note: 'Initial flight reserve', date: daysAgo(now, 21) },
      ],
    },
  ]);

  // Extra Feature #2: Recurring Rules & Subscriptions
  const inDays = (days) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return d;
  };

  await RecurringRule.insertMany([
    {
      userId: demoUser._id,
      title: 'Apartment Rent - Indiranagar',
      amount: 22000,
      type: 'expense',
      category: 'Housing & Rent',
      paymentMethod: 'Bank Transfer',
      frequency: 'monthly',
      nextDueDate: inDays(3),
    },
    {
      userId: demoUser._id,
      title: 'ACT Fibernet Gigabit Broadband',
      amount: 1299,
      type: 'expense',
      category: 'Utilities & Internet',
      paymentMethod: 'UPI',
      frequency: 'monthly',
      nextDueDate: inDays(6),
    },
    {
      userId: demoUser._id,
      title: 'Netflix & Spotify Duo Bundle',
      amount: 849,
      type: 'expense',
      category: 'Subscriptions',
      paymentMethod: 'Credit Card',
      frequency: 'monthly',
      nextDueDate: inDays(11),
    },
    {
      userId: demoUser._id,
      title: 'Monthly Salary Credit',
      amount: 92000,
      type: 'income',
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      frequency: 'monthly',
      nextDueDate: inDays(2),
    },
  ]);

  return { seeded: true, demoEmail: DEMO_USER_EMAIL, adminEmail: DEMO_ADMIN_EMAIL };
}
