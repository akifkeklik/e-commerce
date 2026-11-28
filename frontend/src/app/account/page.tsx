import type { Metadata } from "next";
import { ProfileForm } from "@/features/account/components/profile-form";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Profile</h1>
      <p className="mt-2 text-muted">How we address you and reach you about orders.</p>
      <ProfileForm />
    </>
  );
}
