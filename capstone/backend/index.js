import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDemoDatabase } from './utils/seedData.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();
    await seedDemoDatabase({ forceReset: false });

    const app = createApp();
    app.listen(PORT, () => {
      console.log(`[API] Monetra server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[API] Failed to start server:', err);
    process.exit(1);
  }
}

start();
