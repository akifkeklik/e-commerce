"use client";

import { ChevronRight, Package } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { errorMessage } from "@/shared/api/errors";
import { formatDate, formatMoney, pluralize } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { EmptyState, Skeleton } from "@/shared/ui/primitives";
import { RetryButton } from "@/shared/ui/retry-button";
import { useOrders } from "../hooks";
import { OrderStatusBadge } from "./order-status-badge";

export function OrderList() {
  const [page, setPage] = useState(0);
  const orders = useOrders(page);

  if (orders.isPending)
    return (
      <div className="mt-8 space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
    );
  if (orders.isError)
    return (
      <EmptyState
        className="mt-8"
        title="Orders could not be loaded"
        description={errorMessage(orders.error)}
        action={<RetryButton onRetry={() => orders.refetch()} />}
      />
    );

  const list = orders.data.content ?? [];
  if (list.length === 0)
    return (
      <EmptyState
        className="mt-8"
        icon={<Package />}
        title="No orders yet"
        description="When you place an order it will show up here."
        action={
          <Button asChild>
            <Link href="/products">Start shopping</Link>
          </Button>
        }
      />
    );

  return (
    <>
      <ul className="mt-8 grid gap-3">
        {list.map((order) => (
          <li key={order.id}>
            <Link
              href={`/account/orders/${order.id}`}
              className="flex items-center gap-4 rounded-2xl border bg-surface p-4 transition-colors hover:border-foreground/25"
            >
              <div className="flex -space-x-3">
                {(order.items ?? []).slice(0, 3).map((item) => (
                  <div key={item.id} className="relative size-12 overflow-hidden rounded-xl border-2 border-surface bg-surface-muted">
                    {item.productImage && <Image src={item.productImage} alt="" fill sizes="48px" className="object-cover" />}
                  </div>
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-sm font-medium">{order.orderNumber}</p>
                <p className="text-sm text-muted">
                  {formatDate(order.createdAt)} · {pluralize(order.itemCount ?? 0, "item")}
                </p>
              </div>
              <div className="hidden text-right sm:block">
                <OrderStatusBadge status={order.status} />
                <p className="mt-1 text-sm font-semibold tabular-nums">{formatMoney(order.total, order.currency)}</p>
              </div>
              <ChevronRight className="size-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
      {(orders.data.totalPages ?? 1) > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={orders.data.first} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span className="text-sm text-muted tabular-nums">
            {page + 1} / {orders.data.totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={orders.data.last} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </>
  );
}
