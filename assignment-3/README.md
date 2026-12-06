# Assignment 3: Inventory and Data Management System

RESTful backend for store/warehouse inventory management built strictly with **Node.js**, **Express.js**, **MongoDB / Mongoose**, and **dotenv**.

## Setup

```bash
npm install
cp .env.example .env
npm run seed   # optional: populates 12 sample products across 5 categories
npm start
```

Server starts on `http://localhost:5000` (configurable via `PORT` in `.env`).

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/products` | Create a new product with schema & middleware validation |
| `GET` | `/api/products` | List products with filtering (`category`, `supplier`, `search`, `minPrice`, `maxPrice`, `inStock`), sorting (`sort`, `order`), and pagination (`page`, `limit`) |
| `GET` | `/api/products/:id` | Get a single product by MongoDB ID |
| `PUT` | `/api/products/:id` | Update product details |
| `PATCH` | `/api/products/:id/stock` | Safely adjust stock (`{ "change": 10 }` restock or `{ "change": -3 }` sale; prevents negative inventory) |
| `DELETE` | `/api/products/:id` | Delete a product |
| `GET` | `/api/products/low-stock` | Aggregation report for products where `quantity <= reorderLevel` |
| `GET` | `/api/products/summary` | Category-wise aggregation summary (`totalItems`, `totalQuantity`, `totalStockValue`, `avgPrice`) |
