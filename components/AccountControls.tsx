"use client";

import Link from "next/link";
import { Show, SignOutButton, UserButton, useUser } from "@clerk/nextjs";

/**
 * Header controls: "Log in" for visitors, the account menu for signed-in shoppers.
 * The shared demo account (public metadata { "demo": true }) gets a plain menu
 * without Clerk's "Manage account", so its visitors can't change its email,
 * password or other login details.
 */
export default function AccountControls() {
  const { user } = useUser();
  const isDemo = user?.publicMetadata.demo === true;
  return (
    <>
      <Show when="signed-out">
        <Link href="/sign-in" className="nav-login">
          Log in
        </Link>
      </Show>
      <Show when="signed-in">
        {isDemo ? (
          <span className="demo-account">
            <Link href="/account" className="nav-login">
              Demo account
            </Link>
            <SignOutButton redirectUrl="/">
              <button type="button" className="nav-login demo-logout">
                Log out
              </button>
            </SignOutButton>
          </span>
        ) : (
          <UserButton>
            <UserButton.MenuItems>
              <UserButton.Link label="Your account" labelIcon={<span aria-hidden="true">◎</span>} href="/account" />
            </UserButton.MenuItems>
          </UserButton>
        )}
      </Show>
    </>
  );
}
