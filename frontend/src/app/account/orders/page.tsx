import type { Metadata } from "next";
import { OrderList } from "@/features/orders/components/order-list";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <>
      <h1 className="font-display text-4xl tracking-tight">Orders</h1>
      <p className="mt-2 text-muted">Track, pay for or cancel what you&apos;ve ordered.</p>
      <OrderList />
    </>
  );
}
