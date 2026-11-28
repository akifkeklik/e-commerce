"use client";

import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { errorMessage } from "@/shared/api/errors";
import type { CartItem } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { EmptyState, Skeleton } from "@/shared/ui/primitives";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { RetryButton } from "@/shared/ui/retry-button";
import { useCart, useRemoveCartItem, useUpdateCartItem } from "../hooks";
import { OrderSummaryCard } from "./order-summary-card";

export function CartView() {
  const cart = useCart();

  if (cart.isPending) return <CartSkeleton />;
  if (cart.isError)
    return (
      <EmptyState
        className="mt-10"
        title="We couldn't load your cart"
        description={errorMessage(cart.error)}
        action={<RetryButton onRetry={() => cart.refetch()} />}
      />
    );

  const items = cart.data.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-10"
        icon={<ShoppingBag />}
        title="Your cart is empty"
        description="Find something you'll keep for years."
        action={
          <Button asChild>
            <Link href="/products">Start shopping</Link>
          </Button>
        }
      />
    );
  }

  const unavailable = items.some((i) => !i.inStock || (i.quantity ?? 0) > (i.availableQuantity ?? 0));

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <ul className="divide-y border-y">
        {items.map((item) => (
          <CartLine key={item.id} item={item} />
        ))}
      </ul>
      <OrderSummaryCard subtotal={cart.data.subtotal ?? 0} itemCount={cart.data.itemCount ?? 0}>
        {unavailable && (
          <p className="rounded-xl bg-warning-soft px-3 py-2 text-sm text-warning">
            Some items are no longer available in that quantity. Adjust them to continue.
          </p>
        )}
        <Button asChild size="lg" className="w-full" aria-disabled={unavailable}>
          <Link href={unavailable ? "#" : "/checkout"} onClick={(e) => unavailable && e.preventDefault()}>
            Checkout <ArrowRight />
          </Link>
        </Button>
        <Button asChild variant="link" className="w-full justify-center text-muted">
          <Link href="/products">Continue shopping</Link>
        </Button>
      </OrderSummaryCard>
    </div>
  );
}

function CartLine({ item }: { item: CartItem }) {
  const update = useUpdateCartItem();
  const remove = useRemoveCartItem();
  const busy = update.isPending || remove.isPending;
  const available = item.availableQuantity ?? 0;

  return (
    <li className="flex gap-4 py-6 sm:gap-6" aria-busy={busy || undefined}>
      <Link
        href={`/products/${item.productSlug}`}
        className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:size-28"
      >
        {item.productImage && (
          <Image src={item.productImage} alt={item.productName ?? ""} fill sizes="112px" className="object-cover" />
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <div className="min-w-0">
            <Link href={`/products/${item.productSlug}`} className="font-medium hover:underline">
              {item.productName}
            </Link>
            <p className="mt-0.5 text-sm text-muted">{formatMoney(item.unitPrice)} each</p>
            {!item.inStock ? (
              <p className="mt-1 text-sm text-danger">Sold out</p>
            ) : (
              (item.quantity ?? 0) > available && <p className="mt-1 text-sm text-warning">Only {available} available</p>
            )}
          </div>
          <p className="font-semibold tabular-nums">{formatMoney(item.total)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <QuantityStepper
            size="sm"
            value={item.quantity ?? 1}
            max={Math.max(1, Math.min(available, 20))}
            disabled={busy || !item.inStock}
            onChange={(quantity) =>
              update.mutate({ itemId: item.id!, quantity }, { onError: (e) => toast.error(errorMessage(e)) })
            }
          />
          <Button
            variant="ghost"
            size="sm"
            className="text-muted"
            loading={remove.isPending}
            onClick={() => remove.mutate(item.id!, { onError: (e) => toast.error(errorMessage(e)) })}
          >
            {!remove.isPending && <Trash2 />} Remove
          </Button>
        </div>
      </div>
    </li>
  );
}

function CartSkeleton() {
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-6">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-6">
            <Skeleton className="size-28" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
