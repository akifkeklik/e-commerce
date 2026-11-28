import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";
import { AuthShell } from "@/widgets/auth-shell";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" description="Sign in to see your cart and orders.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
