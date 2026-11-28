"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { OrderStatusBadge } from "@/features/orders/components/order-status-badge";
import { useOrderByNumber, useUpdateOrderStatus } from "@/features/orders/hooks";
import { errorMessage } from "@/shared/api/errors";
import type { OrderStatus } from "@/shared/api/types";
import { formatDate, formatMoney, humanize, pluralize } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Input, Select } from "@/shared/ui/form";
import { Card } from "@/shared/ui/primitives";

/** Mirrors the transitions the API accepts (Order.startProcessing, ship, markOutForDelivery, deliver). */
const NEXT_STATUSES: Record<string, OrderStatus[]> = {
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

/** Look an order up by its number and move it through fulfilment. */
export function OrderDesk() {
  const [input, setInput] = useState("");
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const order = useOrderByNumber(orderNumber);
  const updateStatus = useUpdateOrderStatus();
  const [chosen, setStatus] = useState<OrderStatus | null>(null);
  const options = NEXT_STATUSES[order.data?.status ?? ""] ?? [];
  const status = chosen && options.includes(chosen) ? chosen : options[0];

  function onSearch(event: FormEvent) {
    event.preventDefault();
    const value = input.trim().toUpperCase();
    if (value) setOrderNumber(value);
  }

  return (
    <div className="grid max-w-3xl gap-6">
      <form onSubmit={onSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Order number, e.g. ORD-…"
            aria-label="Order number"
            className="pl-10 font-mono"
          />
        </div>
        <Button type="submit" loading={order.isFetching}>
          Find
        </Button>
      </form>

      {order.isError && <p className="text-sm text-danger">{errorMessage(order.error)}</p>}

      {order.data && (
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-lg font-semibold">{order.data.orderNumber}</p>
              <p className="text-sm text-muted">
                {formatDate(order.data.createdAt, true)} · {pluralize(order.data.itemCount ?? 0, "item")} ·{" "}
                {formatMoney(order.data.total, order.data.currency)}
              </p>
            </div>
            <OrderStatusBadge status={order.data.status} />
          </div>
          <p className="mt-3 text-sm text-muted">
            Payment: {order.data.payment ? humanize(order.data.payment.status) : "none yet"}
          </p>
          {options.length === 0 && (
            <p className="mt-6 border-t pt-6 text-sm text-muted">No further fulfilment step for this order.</p>
          )}
          <div className={options.length === 0 ? "hidden" : "mt-6 flex flex-wrap items-center gap-3 border-t pt-6"}>
            <label htmlFor="order-status" className="text-sm font-medium">
              Move to
            </label>
            <Select id="order-status" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="h-10 w-auto">
              {options.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </Select>
            <Button
              loading={updateStatus.isPending}
              disabled={!status}
              onClick={() =>
                updateStatus.mutate(
                  { orderId: order.data!.id!, status: status! },
                  {
                    onSuccess: () => {
                      toast.success(`Order moved to ${humanize(status)}`);
                      order.refetch();
                    },
                    onError: (error) => toast.error(errorMessage(error)),
                  },
                )
              }
            >
              Update status
            </Button>
          </div>
        </Card>
      )}

      {!orderNumber && (
        <p className="text-sm text-muted">
          Order numbers are on the customer&apos;s confirmation and their{" "}
          <Link href="/account/orders" className="underline underline-offset-2">
            order history
          </Link>
          .
        </p>
      )}
    </div>
  );
}
