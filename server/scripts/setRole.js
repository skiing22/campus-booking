import { config } from '../src/config.js';
import { connectDb, disconnectDb } from '../src/db.js';
import { User } from '../src/models/User.js';

// Used by "npm run make-admin" and "npm run make-super-admin"
const [role, address] = process.argv.slice(2);
const email = address?.trim().toLowerCase();
if (!['admin', 'superadmin'].includes(role) || !email) {
  console.error('Usage: npm run make-admin -- someone@example.com');
  process.exit(1);
}

await connectDb(config.mongoUri);
const user = await User.findOneAndUpdate({ email }, { role });
await disconnectDb();

if (!user) {
  console.error(`No account found for ${email}. Sign up first.`);
  process.exit(1);
}
console.log(`${email} now has the role "${role}".`);
