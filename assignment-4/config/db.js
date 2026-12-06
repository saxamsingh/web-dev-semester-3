const mongoose = require('mongoose');

const connectDB = async (mongoUri) => {
  const uri = mongoUri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/secure_connect_db';
  const conn = await mongoose.connect(uri);
  console.log(`[db] connected to MongoDB: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
