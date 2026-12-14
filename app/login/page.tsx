import type { Metadata } from "next";
import Account from "../account/account";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return <Account mode="login" videoUrl={process.env.AUTH_HOODIE_VIDEO_URL} />;
}
