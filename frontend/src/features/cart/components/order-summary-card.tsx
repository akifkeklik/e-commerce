import type { ReactNode } from "react";
import { formatMoney, pluralize } from "@/shared/lib/format";
import { Card, Separator } from "@/shared/ui/primitives";

export function OrderSummaryCard({
  subtotal,
  itemCount,
  children,
}: {
  subtotal: number;
  itemCount: number;
  children?: ReactNode;
}) {
  return (
    <Card className="h-fit p-6 lg:sticky lg:top-24">
      <h2 className="font-semibold">Order summary</h2>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted">Subtotal ({pluralize(itemCount, "item")})</dt>
          <dd className="tabular-nums">{formatMoney(subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Shipping</dt>
          <dd className="text-success">Free</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted">Discount</dt>
          <dd className="text-muted">Applied at checkout</dd>
        </div>
      </dl>
      <Separator className="my-5" />
      <div className="flex justify-between text-base font-semibold">
        <span>Estimated total</span>
        <span className="tabular-nums">{formatMoney(subtotal)}</span>
      </div>
      {children && <div className="mt-6 grid gap-3">{children}</div>}
    </Card>
  );
}
