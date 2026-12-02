import Transaction from '../models/Transaction.js';

function buildFilter(userId, query) {
  const filter = { userId };

  if (query.type && ['income', 'expense'].includes(query.type)) {
    filter.type = query.type;
  }
  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }
  if (query.paymentMethod && query.paymentMethod !== 'all') {
    filter.paymentMethod = query.paymentMethod;
  }
  if (query.search && query.search.trim()) {
    const regex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { category: regex }, { notes: regex }];
  }

  if (query.month && /^\d{4}-\d{2}$/.test(query.month)) {
    const [year, month] = query.month.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
    const end = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));
    filter.date = { $gte: start, $lte: end };
  } else if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  return filter;
}

export async function listTransactions(req, res, next) {
  try {
    const filter = buildFilter(req.user._id, req.query);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const sortMap = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: 1 },
      amount_desc: { amount: -1 },
      amount_asc: { amount: 1 },
    };
    const sort = sortMap[req.query.sort] || sortMap.date_desc;

    const [items, total, totalsAgg] = await Promise.all([
      Transaction.find(filter).sort(sort).skip(skip).limit(limit),
      Transaction.countDocuments(filter),
      Transaction.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$type',
            sum: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const filteredIncome = totalsAgg.find((t) => t._id === 'income')?.sum || 0;
    const filteredExpense = totalsAgg.find((t) => t._id === 'expense')?.sum || 0;

    res.json({
      success: true,
      transactions: items,
      pagination: {
        total,
        page,
        limit,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
      summary: {
        income: filteredIncome,
        expense: filteredExpense,
        net: filteredIncome - filteredExpense,
      },
    });
  } catch (err) {
    next(err);
  }
}

function parseTransactionDate(dateInput) {
  if (!dateInput) return new Date();
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    if (dateInput.trim() === todayStr) return now;
    return new Date(`${dateInput.trim()}T12:00:00.000Z`);
  }
  return new Date(dateInput);
}

export async function createTransaction(req, res, next) {
  try {
    const { title, amount, type, category, date, paymentMethod, notes, tags } = req.body;
    const transaction = await Transaction.create({
      userId: req.user._id,
      title,
      amount: Number(amount),
      type,
      category,
      date: parseTransactionDate(date),
      paymentMethod: paymentMethod || 'UPI',
      notes: notes || '',
      tags: Array.isArray(tags) ? tags : [],
    });

    res.status(201).json({
      success: true,
      message: 'Transaction recorded.',
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTransaction(req, res, next) {
  try {
    const { title, amount, type, category, date, paymentMethod, notes, tags } = req.body;
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
    }

    if (title !== undefined) transaction.title = title;
    if (amount !== undefined) transaction.amount = Number(amount);
    if (type !== undefined) transaction.type = type;
    if (category !== undefined) transaction.category = category;
    if (date !== undefined) transaction.date = parseTransactionDate(date);
    if (paymentMethod !== undefined) transaction.paymentMethod = paymentMethod;
    if (notes !== undefined) transaction.notes = notes;
    if (Array.isArray(tags)) transaction.tags = tags;

    await transaction.save();

    res.json({
      success: true,
      message: 'Transaction updated.',
      transaction,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTransaction(req, res, next) {
  try {
    const deleted = await Transaction.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found.',
      });
    }

    res.json({
      success: true,
      message: 'Transaction deleted.',
    });
  } catch (err) {
    next(err);
  }
}

export async function exportTransactionsCsv(req, res, next) {
  try {
    const filter = buildFilter(req.user._id, req.query);
    const items = await Transaction.find(filter).sort({ date: -1 }).limit(2000);

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Date', 'Description', 'Type', 'Category', 'Payment Method', 'Amount', 'Notes'];
    const rows = items.map((t) => [
      new Date(t.date).toISOString().slice(0, 10),
      t.title,
      t.type,
      t.category,
      t.paymentMethod,
      t.amount,
      t.notes || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="monetra-transactions-${req.query.month || 'all'}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
