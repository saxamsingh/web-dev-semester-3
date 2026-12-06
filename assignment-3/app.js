const express = require('express');
const productRoutes = require('./routes/productRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    service: 'Inventory and Data Management System',
    status: 'running',
    endpoints: [
      'POST /api/products',
      'GET /api/products',
      'GET /api/products/low-stock',
      'GET /api/products/summary',
      'GET /api/products/:id',
      'PUT /api/products/:id',
      'PATCH /api/products/:id/stock',
      'DELETE /api/products/:id',
    ],
  });
});

app.use('/api/products', productRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
