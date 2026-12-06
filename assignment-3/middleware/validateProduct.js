const mongoose = require('mongoose');

class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

const validateObjectId = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return next(new ApiError(400, `Invalid product ID: ${req.params.id}`));
  }
  return next();
};

const validateCreateProduct = (req, res, next) => {
  const { name, sku, category, price, quantity, reorderLevel, supplier } = req.body || {};
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('name is required and must be at least 2 characters');
  }
  if (!sku || typeof sku !== 'string' || !/^[A-Za-z0-9-]+$/.test(sku.trim())) {
    errors.push('sku is required and may only contain letters, numbers, and hyphens');
  }
  if (!category || typeof category !== 'string' || category.trim().length < 2) {
    errors.push('category is required and must be at least 2 characters');
  }
  if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
    errors.push('price is required and must be a non-negative number');
  }
  if (quantity !== undefined && (!Number.isInteger(quantity) || quantity < 0)) {
    errors.push('quantity must be a non-negative integer');
  }
  if (reorderLevel !== undefined && (!Number.isInteger(reorderLevel) || reorderLevel < 0)) {
    errors.push('reorderLevel must be a non-negative integer');
  }
  if (!supplier || typeof supplier !== 'string' || supplier.trim().length < 2) {
    errors.push('supplier is required and must be at least 2 characters');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }
  return next();
};

const validateUpdateProduct = (req, res, next) => {
  const body = req.body || {};
  const allowedFields = ['name', 'sku', 'category', 'price', 'quantity', 'reorderLevel', 'supplier'];
  const providedFields = Object.keys(body).filter((key) => allowedFields.includes(key));

  if (providedFields.length === 0) {
    return next(new ApiError(400, 'Provide at least one valid product field to update'));
  }

  const errors = [];
  if (body.name !== undefined && (typeof body.name !== 'string' || body.name.trim().length < 2)) {
    errors.push('name must be at least 2 characters');
  }
  if (body.sku !== undefined && (typeof body.sku !== 'string' || !/^[A-Za-z0-9-]+$/.test(body.sku.trim()))) {
    errors.push('sku may only contain letters, numbers, and hyphens');
  }
  if (body.category !== undefined && (typeof body.category !== 'string' || body.category.trim().length < 2)) {
    errors.push('category must be at least 2 characters');
  }
  if (body.price !== undefined && (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0)) {
    errors.push('price must be a non-negative number');
  }
  if (body.quantity !== undefined && (!Number.isInteger(body.quantity) || body.quantity < 0)) {
    errors.push('quantity must be a non-negative integer');
  }
  if (body.reorderLevel !== undefined && (!Number.isInteger(body.reorderLevel) || body.reorderLevel < 0)) {
    errors.push('reorderLevel must be a non-negative integer');
  }
  if (body.supplier !== undefined && (typeof body.supplier !== 'string' || body.supplier.trim().length < 2)) {
    errors.push('supplier must be at least 2 characters');
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }
  return next();
};

const validateStockAdjustment = (req, res, next) => {
  const { change } = req.body || {};
  if (typeof change !== 'number' || !Number.isInteger(change) || change === 0) {
    return next(new ApiError(400, 'change must be a non-zero integer (positive to restock, negative for sale)'));
  }
  return next();
};

module.exports = {
  ApiError,
  validateObjectId,
  validateCreateProduct,
  validateUpdateProduct,
  validateStockAdjustment,
};
