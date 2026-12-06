require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');

const sampleProducts = [
  { name: 'Study Table', sku: 'FURN-TB-812', category: 'Furniture', price: 3999, quantity: 2, reorderLevel: 4, supplier: 'IKEA India' },
  { name: 'Ergonomic Office Chair', sku: 'FURN-CH-204', category: 'Furniture', price: 7499, quantity: 9, reorderLevel: 5, supplier: 'Godrej Interio' },
  { name: 'Wireless Mechanical Keyboard', sku: 'ELEC-KB-101', category: 'Electronics', price: 4299, quantity: 28, reorderLevel: 10, supplier: 'Logitech India' },
  { name: '27-inch IPS Monitor', sku: 'ELEC-MN-305', category: 'Electronics', price: 14999, quantity: 12, reorderLevel: 5, supplier: 'Dell Technologies' },
  { name: 'USB-C Hub 7-in-1', sku: 'ELEC-HB-412', category: 'Electronics', price: 1749, quantity: 40, reorderLevel: 15, supplier: 'Anker India' },
  { name: 'Noise Cancelling Headphones', sku: 'ELEC-HP-518', category: 'Electronics', price: 1499, quantity: 16, reorderLevel: 8, supplier: 'boAt Audio' },
  { name: 'Cotton Polo T-Shirt', sku: 'APRL-TS-011', category: 'Apparel', price: 799, quantity: 55, reorderLevel: 20, supplier: 'Allen Solly' },
  { name: 'Denim Jacket', sku: 'APRL-JK-029', category: 'Apparel', price: 1999, quantity: 23, reorderLevel: 10, supplier: 'Levis India' },
  { name: 'Gel Pen Pack of 15', sku: 'STNY-PN-713', category: 'Stationery', price: 120, quantity: 40, reorderLevel: 20, supplier: 'Cello Pens' },
  { name: 'A4 Spiral Notebook Set', sku: 'STNY-NB-720', category: 'Stationery', price: 350, quantity: 4, reorderLevel: 10, supplier: 'Classmate' },
  { name: 'Stainless Steel Water Bottle', sku: 'KTCN-WB-901', category: 'Kitchen', price: 599, quantity: 3, reorderLevel: 8, supplier: 'Milton India' },
  { name: 'Ceramic Coffee Mug', sku: 'KTCN-MG-905', category: 'Kitchen', price: 249, quantity: 5, reorderLevel: 5, supplier: 'Borosil' },
];

const seed = async () => {
  try {
    await connectDB();
    await Product.deleteMany({});
    const inserted = await Product.insertMany(sampleProducts);
    console.log(`[seed] inserted ${inserted.length} sample products`);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seed();
