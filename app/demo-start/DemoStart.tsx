"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";

// Where demo visitors land once they're logged in.
const LANDING = "/#background";
// Remembers that we already went back for a fresh ticket, so a broken setup
// shows a message instead of bouncing between pages forever.
const RETRIED = "carmatch-demo-retried";

/**
 * Logs the visitor into the demo account with the one-time ticket that /demo put
 * in the URL fragment. A ticket works once and expires in two minutes, so when
 * this page is reopened (refresh, back button, restored tab) the ticket is stale:
 * then it goes back to /demo for a fresh one rather than showing an error.
 */
export default function DemoStart() {
  const clerk = useClerk();
  const { isLoaded } = useAuth();
  const { user } = useUser();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  // Read once, before the address bar is wiped.
  const params = useRef<URLSearchParams | null>(null);

  useEffect(() => {
    if (params.current === null) {
      params.current = new URLSearchParams(window.location.hash.slice(1));
      window.history.replaceState(null, "", "/demo-start");
    }
    if (!isLoaded || started.current) return;
    started.current = true;

    const ticket = params.current.get("t");
    const key = params.current.get("k");

    const retry = () => {
      if (!key || sessionStorage.getItem(RETRIED)) {
        sessionStorage.removeItem(RETRIED);
        setFailed(true);
        return;
      }
      sessionStorage.setItem(RETRIED, "1");
      window.location.replace(`/demo?key=${encodeURIComponent(key)}`);
    };

    (async () => {
      // Already in the demo account: nothing to do.
      if (user?.publicMetadata.demo === true) {
        sessionStorage.removeItem(RETRIED);
        window.location.replace(LANDING);
        return;
      }
      if (!ticket || !clerk.client) return retry();
      try {
        // Someone else is logged in on this browser: switch to the demo account.
        if (user) await clerk.signOut();
        const signIn = await clerk.client.signIn.create({ strategy: "ticket", ticket });
        if (signIn.status !== "complete" || !signIn.createdSessionId) return retry();
        await clerk.setActive({ session: signIn.createdSessionId });
        sessionStorage.removeItem(RETRIED);
        window.location.replace(LANDING);
      } catch (error) {
        console.warn("demo ticket not accepted, getting a fresh one", error);
        retry();
      }
    })();
  }, [isLoaded, user, clerk]);

  if (failed) {
    return (
      <div className="demo-start">
        <h1>The demo couldn&rsquo;t open</h1>
        <p>Please open the demo link again from where you found it.</p>
        <a href="/" className="button button-primary">
          Go to CarMatch AI
        </a>
      </div>
    );
  }
  return (
    <div className="demo-start" aria-live="polite">
      <h1>Opening the demo…</h1>
      <p>Logging you in to the demo account. This takes a second.</p>
    </div>
  );
}
