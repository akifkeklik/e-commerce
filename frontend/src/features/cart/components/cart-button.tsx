"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "../hooks";

export function CartButton() {
  const { data: cart } = useCart();
  const count = cart?.itemCount ?? 0;
  return (
    <Link
      href="/cart"
      className="relative grid size-10 place-items-center rounded-full transition-colors hover:bg-surface-muted"
      aria-label={count > 0 ? `Cart, ${count} items` : "Cart"}
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute top-1 right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-foreground tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
