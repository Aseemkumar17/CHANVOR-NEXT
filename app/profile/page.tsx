import type { Metadata } from "next";
import Account from "../account/account";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfilePage() {
  return <Account mode="profile" videoUrl={process.env.AUTH_HOODIE_VIDEO_URL} />;
}
