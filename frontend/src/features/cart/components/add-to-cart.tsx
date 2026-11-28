"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/features/auth/hooks";
import { errorMessage } from "@/shared/api/errors";
import { Button } from "@/shared/ui/button";
import { QuantityStepper } from "@/shared/ui/quantity-stepper";
import { useAddToCart } from "../hooks";

export function AddToCart({
  productId,
  productSlug,
  inStock,
  maxQuantity,
}: {
  productId: string;
  productSlug: string;
  inStock: boolean;
  maxQuantity: number;
}) {
  const [quantity, setQuantity] = useState(1);
  const { isSignedIn, isLoading } = useSession();
  const addToCart = useAddToCart();
  const router = useRouter();

  function add() {
    if (!isSignedIn) {
      router.push(`/login?next=${encodeURIComponent(`/products/${productSlug}`)}`);
      return;
    }
    addToCart.mutate(
      { productId, quantity },
      {
        onSuccess: () =>
          toast.success("Added to your cart", {
            action: { label: "View cart", onClick: () => router.push("/cart") },
          }),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <QuantityStepper value={quantity} onChange={setQuantity} max={Math.max(1, Math.min(maxQuantity, 20))} disabled={!inStock} />
      <Button size="lg" className="min-w-52 flex-1" onClick={add} disabled={!inStock || isLoading} loading={addToCart.isPending}>
        {!addToCart.isPending && <ShoppingBag />}
        {inStock ? "Add to cart" : "Sold out"}
      </Button>
      {!isLoading && !isSignedIn && inStock && (
        <p className="w-full text-xs text-muted">
          <Link href={`/login?next=${encodeURIComponent(`/products/${productSlug}`)}`} className="underline underline-offset-2">
            Sign in
          </Link>{" "}
          to add items — the demo account is one click away.
        </p>
      )}
    </div>
  );
}
