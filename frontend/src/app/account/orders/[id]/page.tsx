import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetail } from "@/features/orders/components/order-detail";
import { Skeleton } from "@/shared/ui/primitives";

export const metadata: Metadata = { title: "Order" };

export default function OrderPage({ params }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <OrderLoader params={params} />
    </Suspense>
  );
}

async function OrderLoader({ params }: Pick<PageProps<"/account/orders/[id]">, "params">) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
