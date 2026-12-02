import 'dotenv/config';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDemoDatabase } from './seedData.js';

async function run() {
  try {
    await connectDB();
    const res = await seedDemoDatabase({ forceReset: true });
    console.log('[Seed] Completed:', res);
  } catch (err) {
    console.error('[Seed] Failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

run();
