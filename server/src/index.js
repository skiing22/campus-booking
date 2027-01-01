import { createApp } from './app.js';
import { config } from './config.js';
import { connectDb, disconnectDb } from './db.js';
import { resetDemoData } from './seed/reset.js';
import { toDay } from './utils/slots.js';

await connectDb(config.mongoUri);

// A public demo starts fresh when the server starts, and again after midnight in
// India, so its sample dates never get old even if the server runs for weeks.
if (config.demoMode) {
  await resetDemoData();
  let lastReset = toDay(new Date());
  setInterval(() => {
    const today = toDay(new Date());
    if (today === lastReset) return;
    lastReset = today;
    resetDemoData().catch((err) => console.error('Demo reset failed:', err.message));
  }, 5 * 60 * 1000).unref();
}

const server = createApp().listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});

// The host's proxy reuses connections. Node closes idle ones after 5 seconds by
// default, and a request sent at that moment fails with "502 Bad Gateway".
// So keep them open longer than the proxy does.
server.keepAliveTimeout = 120_000;
server.headersTimeout = 125_000;

function shutDown() {
  setTimeout(() => process.exit(1), 10_000).unref(); // do not hang forever
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}
process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);
