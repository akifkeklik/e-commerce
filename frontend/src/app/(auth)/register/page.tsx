import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/components/register-form";
import { AuthShell } from "@/widgets/auth-shell";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create an account" description="Save your cart, track orders and leave reviews.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
