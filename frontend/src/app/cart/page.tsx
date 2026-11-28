import type { Metadata } from "next";
import { CartView } from "@/features/cart/components/cart-view";
import { Container, PageHeader } from "@/shared/ui/primitives";

export const metadata: Metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <Container className="py-10">
      <PageHeader title="Your cart" />
      <CartView />
    </Container>
  );
}
