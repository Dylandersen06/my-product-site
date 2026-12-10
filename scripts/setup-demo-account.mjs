// Creates or fixes the grader's demo account in Clerk, so it can log in with the
// normal login form and use the AI advisor:
//   - the email exists and is verified (Backend API users are created verified)
//   - the password is whatever you type when asked
//   - public metadata { "plan": "monthly" }, which unlocks the advisor (lib/plan.ts)
//   - public metadata { "demo": true } and self-deletion off, so visitors get no
//     way to change its login details from the site (components/AccountControls.tsx)
//
// Run it from the project folder:  node scripts/setup-demo-account.mjs
// It asks for your Clerk secret key and the demo password, and stores neither.
// Use the secret key for the instance the live site uses (sk_live_… for a
// production instance, sk_test_… for a development one).

import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";

const DEMO_EMAIL = "demo@demo.com";
const API = "https://api.clerk.com/v1";

const rl = createInterface({ input: stdin, output: stdout, terminal: stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
async function ask(prompt) {
  stdout.write(prompt);
  const { value, done } = await lines.next();
  return done ? "" : value;
}
const secretKey = (process.env.CLERK_SECRET_KEY || (await ask("Clerk secret key (sk_…): "))).trim();
const password = await ask(`Password for ${DEMO_EMAIL}: `);
rl.close();

if (!secretKey.startsWith("sk_")) throw new Error("That doesn't look like a Clerk secret key. It starts with sk_.");
if (!password) throw new Error("Enter a password.");

async function clerk(method, path, body) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.errors?.map((e) => e.long_message || e.message).join(" ") || response.statusText;
    throw new Error(`Clerk ${method} ${path} failed (${response.status}): ${detail}`);
  }
  return data;
}

const found = await clerk("GET", `/users?email_address=${encodeURIComponent(DEMO_EMAIL)}`);
const existing = Array.isArray(found) ? found[0] : undefined;
// skip_password_checks lets a common password through Clerk's strength and breach checks.
const passwordFields = { password, skip_password_checks: true, sign_out_of_other_sessions: true, delete_self_enabled: false };
const metadata = { public_metadata: { ...(existing?.public_metadata ?? {}), plan: "monthly", demo: true } };

let user;
if (existing) {
  user = await clerk("PATCH", `/users/${existing.id}`, passwordFields);
  user = await clerk("PATCH", `/users/${existing.id}/metadata`, metadata);
  console.log(`Updated ${DEMO_EMAIL}: new password set, plan "monthly", locked as the demo.`);
} else {
  const { sign_out_of_other_sessions, ...createFields } = passwordFields;
  user = await clerk("POST", "/users", { email_address: [DEMO_EMAIL], ...createFields, ...metadata });
  console.log(`Created ${DEMO_EMAIL} with that password and plan "monthly", locked as the demo.`);
}

const email = user.email_addresses?.find((e) => e.email_address === DEMO_EMAIL);
console.log(`Email verified: ${email?.verification?.status === "verified" ? "yes" : "no — verify it in the Clerk dashboard"}`);
console.log(`Public metadata: ${JSON.stringify(user.public_metadata)}`);
