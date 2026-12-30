import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { User } from '../src/models/User.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- someone@example.com');
  process.exit(1);
}

await connectDb(config.mongoUri);
const user = await User.findOneAndUpdate({ email }, { role: 'admin' });
await disconnectDb();

if (!user) {
  console.error(`No account found for ${email}. Sign up first.`);
  process.exit(1);
}
console.log(`${email} is now an admin.`);
