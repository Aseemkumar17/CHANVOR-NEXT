"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AccountLink() {
  const router = useRouter();

  return <Link href="/profile" onNavigate={(event) => {
    event.preventDefault();
    const { pathname, search, hash } = window.location;
    router.push("/profile?" + new URLSearchParams({ next: pathname + search + hash }));
  }}>Account</Link>;
}
