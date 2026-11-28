"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Container } from "@/shared/ui/primitives";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="grid place-items-center py-28 text-center">
      <h1 className="font-display text-5xl tracking-tight">Something went wrong</h1>
      <p className="mt-3 max-w-md text-muted">
        The store hit an unexpected problem. If the demo API was asleep, trying again usually fixes it.
      </p>
      <Button className="mt-8" onClick={reset}>
        <RotateCw /> Try again
      </Button>
    </Container>
  );
}
