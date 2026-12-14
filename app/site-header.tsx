"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountLink from "./account/account-link";

export function HeaderLayout({ pathname }: { pathname?: string | null }) {
  const home = pathname === "/";
  const collection = pathname === "/collection";
  const account = pathname === "/login" || pathname === "/signup" || pathname === "/profile";
  const theme = home ? "home" : account ? "account" : "store";

  return <header className="site-header" data-theme={theme}>
    <nav aria-label="Main navigation">
      <Link href="/" className="wordmark" aria-label="CHANVOR home" aria-current={home ? "page" : undefined}>CHANVOR</Link>
      <div className="navlinks">
        <Link href="/collection" aria-current={collection ? "page" : pathname?.startsWith("/collection/") ? "location" : undefined}>Collection</Link>
        <Link href="/#about">About</Link>
        <Link href="/#contact">Contact</Link>
        <AccountLink />
      </div>
    </nav>
  </header>;
}

export default function SiteHeader() {
  return <HeaderLayout pathname={usePathname()} />;
}
