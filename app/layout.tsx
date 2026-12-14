import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SiteHeader, { HeaderLayout } from "./site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CHANVOR — The Founding Edit", template: "%s | CHANVOR" },
  description: "Explore the CHANVOR menswear collection and discover the details behind each piece.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <Suspense fallback={<HeaderLayout />}><SiteHeader /></Suspense>
    {children}
    <footer>
      <Link href="/" className="wordmark">CHANVOR</Link>
      <div><Link href="/collection">Collection</Link><Link href="/#about">About CHANVOR</Link><Link href="/#contact">Contact us</Link></div>
      <small>© CHANVOR 2026</small>
    </footer>
  </body></html>;
}
