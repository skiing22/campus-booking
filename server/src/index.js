import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';
import { resetDemoData } from './seed/reset.js';

await connectDb(config.mongoUri);

// A public demo starts fresh each time the server starts.
if (config.demoMode) await resetDemoData();

const server = createApp().listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});

function shutDown() {
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);
