// Promote an account: npx tsx scripts/promote.ts <email> <STAFF|FLORIST|ADMIN>
// Run with tsx. Bypasses the app — direct DB write for the owner.
import { db } from "../src/prisma/db";

async function main() {
  const [email, role] = process.argv.slice(2);
  if (!email || !["STAFF", "FLORIST", "ADMIN", "CUSTOMER"].includes(role ?? "")) {
    console.error("Usage: npx tsx scripts/promote.ts <email> <STAFF|FLORIST|ADMIN|CUSTOMER>");
    process.exit(1);
  }
  const user = await db.orm.public.User.where({ email: email.toLowerCase() }).first();
  if (!user) {
    console.error("No account for that email — sign in once first, then promote.");
    process.exit(1);
  }
  await db.orm.public.User.where({ id: user.id }).update({ role: role as "STAFF" });
  console.log(`${email} → ${role}`);
}

main().then(() => process.exit(0));
