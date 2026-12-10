import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Log in · CarMatch AI" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Old demo links sent visitors here with a one-time login ticket, and LinkedIn
  // saved that address when the link was first posted. The ticket has long
  // expired, so Clerk would say "This link has expired". Hand it to /demo-start
  // instead, which tries it and, when it's stale, fetches a fresh one via /demo.
  // (The demo key is public: it's in the shared link.)
  const { __clerk_ticket: ticket } = await searchParams;
  const key = process.env.DEMO_KEY_LINK;
  if (typeof ticket === "string" && ticket && key) {
    redirect(`/demo-start#${new URLSearchParams({ t: ticket, k: key })}`);
  }

  return (
    <div className="container auth-page">
      <SignIn />
    </div>
  );
}
