import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';

let memoryServer = null;
let isUsingMemoryDb = false;

export async function connectDB({ ephemeral = false } = {}) {
  const configuredUri = process.env.MONGO_URI?.trim();
  const isProduction = process.env.NODE_ENV === 'production';

  if (configuredUri && !ephemeral) {
    try {
      const conn = await mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 8000,
      });
      isUsingMemoryDb = false;
      console.log(`[DB] Connected to MongoDB: ${conn.connection.host}`);
      return { uri: configuredUri, isMemory: false };
    } catch (err) {
      if (isProduction) {
        throw new Error(`MongoDB connection failed in production: ${err.message}`);
      }
      console.warn(
        `[DB] Could not connect to MONGO_URI (${err.message}). Falling back to local embedded MongoDB...`
      );
    }
  } else if (isProduction && !ephemeral) {
    throw new Error('MONGO_URI is required in production so data persists across deploys.');
  }

  // Local dev & automated tests only (mongodb-memory-server is a devDependency)
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const options = {};
  if (!ephemeral) {
    const dbPath = path.resolve(process.cwd(), '.mongo-data');
    fs.mkdirSync(dbPath, { recursive: true });
    options.instance = {
      dbPath,
      storageEngine: 'wiredTiger',
    };
  }

  memoryServer = await MongoMemoryServer.create(options);
  const memUri = memoryServer.getUri('monetra');
  await mongoose.connect(memUri);
  isUsingMemoryDb = true;
  console.log(
    `[DB] Connected to embedded MongoDB (${ephemeral ? 'in-memory test' : 'local dev .mongo-data'})`
  );
  return { uri: memUri, isMemory: true };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function getDbMode() {
  return isUsingMemoryDb ? 'embedded-mongodb' : 'external-mongodb';
}
