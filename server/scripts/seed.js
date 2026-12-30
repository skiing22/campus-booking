import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { resetDemoData } from '../src/seed/reset.js';

if (config.isProduction && !config.demoMode) {
  console.error('Refusing to run: this deletes all data, and DEMO_MODE is not on.');
  process.exit(1);
}

await connectDb(config.mongoUri);
await resetDemoData();
await disconnectDb();
console.log('Sample data loaded.');
