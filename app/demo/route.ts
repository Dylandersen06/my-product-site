import { timingSafeEqual } from "node:crypto";
import { clerkClient } from "@clerk/nextjs/server";

export const dynamic = "force-dynamic";

// A link that logs the visitor straight into the shared demo account, which has
// the monthly plan (see scripts/setup-demo-account.mjs), so they can try the AI
// advisor without a password or a payment. It lands on the homepage's
// "Our background" section (/#background), which explains the project:
//
//   https://<your site>/demo?key=<DEMO_KEY_LINK>
//
// Off unless DEMO_KEY_LINK is set, and the key must match, so only people you
// give the link to can use it. Change or remove DEMO_KEY_LINK to turn it off.
// Visitors get no way to change the account's email, password or other login
// details from the site (see lockDown below and components/AccountControls.tsx).

const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "demo@demo.com";
const TOKEN_SECONDS = 120; // just long enough for the redirect to the login page

function keyMatches(given: string | null): boolean {
  const expected = process.env.DEMO_KEY_LINK;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

type Clerk = Awaited<ReturnType<typeof clerkClient>>;
type User = Awaited<ReturnType<Clerk["users"]["getUser"]>>;

/**
 * Keeps the shared demo account's login details from being changed by its visitors:
 * marks it as the demo (which swaps the account menu for one with no settings,
 * see components/AccountControls.tsx), stops it deleting itself, and undoes any
 * email address or phone number someone added. Only writes when something is off.
 */
async function lockDown(clerk: Clerk, demo: User): Promise<void> {
  const demoEmail = demo.emailAddresses.find((e) => e.emailAddress.toLowerCase() === DEMO_EMAIL.toLowerCase());
  if (demoEmail && demo.primaryEmailAddressId !== demoEmail.id) {
    await clerk.users.updateUser(demo.id, { primaryEmailAddressID: demoEmail.id });
  }
  for (const extra of demo.emailAddresses.filter((e) => e.id !== demoEmail?.id)) {
    await clerk.emailAddresses.deleteEmailAddress(extra.id);
  }
  for (const phone of demo.phoneNumbers) await clerk.phoneNumbers.deletePhoneNumber(phone.id);
  if (demo.deleteSelfEnabled) await clerk.users.updateUser(demo.id, { deleteSelfEnabled: false });
  if (demo.publicMetadata.demo !== true) await clerk.users.updateUserMetadata(demo.id, { publicMetadata: { demo: true } });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!keyMatches(url.searchParams.get("key"))) return new Response("Not found", { status: 404 });

  try {
    const clerk = await clerkClient();
    const { data } = await clerk.users.getUserList({ emailAddress: [DEMO_EMAIL], limit: 1 });
    const demo = data[0];
    if (!demo) {
      console.error("demo link: no Clerk user with the demo email");
      return new Response("The demo account isn't set up yet.", { status: 503 });
    }
    await lockDown(clerk, demo);
    const { token } = await clerk.signInTokens.createSignInToken({ userId: demo.id, expiresInSeconds: TOKEN_SECONDS });

    // /demo-start spends the ticket in the browser and logs the visitor in. The
    // ticket and key go in the #fragment, which browsers never send to a server,
    // and that page wipes them from the address bar at once. If the ticket has
    // already been used or has expired (a refresh, the back button, a reopened
    // tab), it comes back here for a fresh one instead of showing an error.
    const start = new URL("/demo-start", url.origin);
    start.hash = new URLSearchParams({ t: token, k: url.searchParams.get("key") ?? "" }).toString();
    return new Response(null, { status: 307, headers: { Location: start.toString(), "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("demo link failed", error instanceof Error ? error.message : error);
    return new Response("Couldn't open the demo. Please try again.", { status: 502 });
  }
}
