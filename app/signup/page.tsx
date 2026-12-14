import type { Metadata } from "next";
import Account from "../account/account";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return <Account mode="signup" videoUrl={process.env.AUTH_HOODIE_VIDEO_URL} />;
}
