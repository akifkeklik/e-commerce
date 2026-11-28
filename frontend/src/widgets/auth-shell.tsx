import type { ReactNode } from "react";
import { Container } from "@/shared/ui/primitives";

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Container className="grid place-items-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center font-display text-4xl tracking-tight">{title}</h1>
        <p className="mt-2 text-center text-muted">{description}</p>
        <div className="mt-8 rounded-3xl border bg-surface p-6 shadow-sm sm:p-8">{children}</div>
      </div>
    </Container>
  );
}
