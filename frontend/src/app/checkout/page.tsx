import type { Metadata } from "next";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { Container, PageHeader } from "@/shared/ui/primitives";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return (
    <Container className="py-10">
      <PageHeader title="Checkout" description="Stock is reserved the moment you place the order." />
      <CheckoutForm />
    </Container>
  );
}
