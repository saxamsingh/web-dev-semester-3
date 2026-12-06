const Product = require('../models/Product');
const { ApiError } = require('../middleware/validateProduct');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseSortOption = (sortParam, orderParam) => {
  const allowedFields = new Set(['name', 'sku', 'category', 'price', 'quantity', 'reorderLevel', 'supplier', 'createdAt', 'updatedAt']);

  if (!sortParam) {
    return { createdAt: -1 };
  }

  const sortObj = {};
  const parts = String(sortParam).split(',').map((s) => s.trim()).filter(Boolean);

  for (const part of parts) {
    let field = part;
    let direction = orderParam === 'asc' ? 1 : orderParam === 'desc' ? -1 : 1;

    if (part.startsWith('-')) {
      field = part.slice(1);
      direction = -1;
    } else if (part.includes(':')) {
      const [f, dir] = part.split(':');
      field = f.trim();
      direction = dir?.trim().toLowerCase() === 'desc' ? -1 : 1;
    }

    if (allowedFields.has(field)) {
      sortObj[field] = direction;
    }
  }

  return Object.keys(sortObj).length > 0 ? sortObj : { createdAt: -1 };
};

// POST /api/products
const createProduct = async (req, res, next) => {
  try {
    const { name, sku, category, price, quantity, reorderLevel, supplier } = req.body;
    const normalizedSku = String(sku).trim().toUpperCase();
    const existing = await Product.findOne({ sku: normalizedSku });
    if (existing) {
      return next(new ApiError(409, `Duplicate value for sku: ${normalizedSku}`));
    }

    const product = await Product.create({
      name,
      sku: normalizedSku,
      category,
      price,
      quantity,
      reorderLevel,
      supplier,
    });
    return res.status(201).json(product);
  } catch (err) {
    return next(err);
  }
};

// GET /api/products — Filtering, Sorting & Pagination
const getAllProducts = async (req, res, next) => {
  try {
    const {
      category,
      supplier,
      search,
      minPrice,
      maxPrice,
      minQuantity,
      maxQuantity,
      inStock,
      sort,
      order,
      page = 1,
      limit = 10,
    } = req.query;

    const filter = {};

    if (category) {
      filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, 'i');
    }

    if (supplier) {
      filter.supplier = new RegExp(escapeRegex(String(supplier).trim()), 'i');
    }

    if (search) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: regex }, { sku: regex }, { category: regex }, { supplier: regex }];
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
        filter.price.$gte = Number(minPrice);
      }
      if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
        filter.price.$lte = Number(maxPrice);
      }
      if (Object.keys(filter.price).length === 0) delete filter.price;
    }

    if (minQuantity !== undefined || maxQuantity !== undefined) {
      filter.quantity = {};
      if (minQuantity !== undefined && !Number.isNaN(Number(minQuantity))) {
        filter.quantity.$gte = Number(minQuantity);
      }
      if (maxQuantity !== undefined && !Number.isNaN(Number(maxQuantity))) {
        filter.quantity.$lte = Number(maxQuantity);
      }
      if (Object.keys(filter.quantity).length === 0) delete filter.quantity;
    }

    if (inStock === 'true') {
      filter.quantity = { ...(filter.quantity || {}), $gt: 0 };
    } else if (inStock === 'false') {
      filter.quantity = 0;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;
    const sortObj = parseSortOption(sort, order);

    const [total, products] = await Promise.all([
      Product.countDocuments(filter),
      Product.find(filter).sort(sortObj).skip(skip).limit(limitNum),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limitNum));

    return res.status(200).json({
      total,
      page: pageNum,
      totalPages,
      count: products.length,
      products,
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/products/:id
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return next(new ApiError(404, 'Product not found'));
    }
    return res.status(200).json(product);
  } catch (err) {
    return next(err);
  }
};

// PUT /api/products/:id
const updateProduct = async (req, res, next) => {
  try {
    const updates = {};
    const allowedFields = ['name', 'sku', 'category', 'price', 'quantity', 'reorderLevel', 'supplier'];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      return next(new ApiError(404, 'Product not found'));
    }

    return res.status(200).json(product);
  } catch (err) {
    return next(err);
  }
};

// PATCH /api/products/:id/stock — Safe atomic stock restock (+change) or sale (-change)
const adjustStock = async (req, res, next) => {
  try {
    const { change } = req.body;
    const { id } = req.params;

    const query = change < 0
      ? { _id: id, quantity: { $gte: Math.abs(change) } }
      : { _id: id };

    const updated = await Product.findOneAndUpdate(
      query,
      { $inc: { quantity: change } },
      { new: true, runValidators: true }
    );

    if (!updated) {
      const exists = await Product.findById(id);
      if (!exists) {
        return next(new ApiError(404, 'Product not found'));
      }
      return next(
        new ApiError(
          400,
          `Insufficient stock: available quantity is ${exists.quantity}, cannot deduct ${Math.abs(change)}`
        )
      );
    }

    return res.status(200).json({
      message: 'Stock updated',
      product: updated,
    });
  } catch (err) {
    return next(err);
  }
};

// DELETE /api/products/:id
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return next(new ApiError(404, 'Product not found'));
    }
    return res.status(200).json({
      message: 'Product deleted',
      id: product._id.toString(),
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/products/low-stock — Aggregation report for items at or below reorderLevel
const getLowStockProducts = async (req, res, next) => {
  try {
    const lowStockItems = await Product.aggregate([
      {
        $match: {
          $expr: { $lte: ['$quantity', '$reorderLevel'] },
        },
      },
      {
        $addFields: {
          stockValue: { $round: [{ $multiply: ['$price', '$quantity'] }, 2] },
          id: { $toString: '$_id' },
        },
      },
      {
        $sort: { quantity: 1, name: 1 },
      },
    ]);

    return res.status(200).json({
      count: lowStockItems.length,
      lowStockItems,
    });
  } catch (err) {
    return next(err);
  }
};

// GET /api/products/summary — Category-wise inventory aggregation pipeline
const getCategorySummary = async (req, res, next) => {
  try {
    const summary = await Product.aggregate([
      {
        $group: {
          _id: '$category',
          totalItems: { $sum: 1 },
          totalQuantity: { $sum: '$quantity' },
          totalStockValue: { $sum: { $multiply: ['$price', '$quantity'] } },
          avgPrice: { $avg: '$price' },
        },
      },
      {
        $project: {
          _id: 1,
          totalItems: 1,
          totalQuantity: 1,
          totalStockValue: { $round: ['$totalStockValue', 2] },
          avgPrice: { $round: ['$avgPrice', 2] },
        },
      },
      {
        $sort: { totalStockValue: -1 },
      },
    ]);

    return res.status(200).json({
      categories: summary.length,
      summary,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  adjustStock,
  deleteProduct,
  getLowStockProducts,
  getCategorySummary,
};
