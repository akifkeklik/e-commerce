import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { Container } from "@/shared/ui/primitives";

export default function NotFound() {
  return (
    <Container className="grid place-items-center py-28 text-center">
      <p className="font-mono text-sm text-muted">404</p>
      <h1 className="mt-3 font-display text-5xl tracking-tight">This page wandered off</h1>
      <p className="mt-3 max-w-md text-muted">The product may have sold out for good, or the link is mistyped.</p>
      <Button asChild className="mt-8">
        <Link href="/products">Browse the shop</Link>
      </Button>
    </Container>
  );
}
