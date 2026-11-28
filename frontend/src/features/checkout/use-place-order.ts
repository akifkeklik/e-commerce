"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { useCreateOrder, usePayOrder } from "@/features/orders/hooks";
import { api } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import { queryKeys } from "@/shared/api/query-keys";
import type { CartItem, CreateOrderRequest, Order } from "@/shared/api/types";
import type { CheckoutValues } from "./schema";

type Step = "idle" | "ordering" | "paying";
export type PlaceOrderResult = { order: Order; paid: true } | { order: Order; paid: false; paymentError: string };

/**
 * Checkout is two API calls: create the order (prices, stock and the discount are decided
 * and reserved server-side, atomically), then pay it. A declined payment leaves a pending
 * order the shopper can pay again from the order page, so the cart is emptied either way.
 */
export function usePlaceOrder() {
  const [step, setStep] = useState<Step>("idle");
  const createOrder = useCreateOrder();
  const payOrder = usePayOrder();
  const queryClient = useQueryClient();
  // One key per distinct checkout: retrying after a dropped connection returns the same order.
  const attempt = useRef<{ body: string; key: string } | null>(null);

  async function placeOrder(items: CartItem[], values: CheckoutValues): Promise<PlaceOrderResult> {
    setStep("ordering");
    try {
      const body: CreateOrderRequest = {
        items: items.map((i) => ({ productId: i.productId!, quantity: i.quantity! })),
        shippingAddress: values.address,
        discountCode: values.discountCode || undefined,
        notes: values.notes || undefined,
        shippingMethod: "STANDARD",
        paymentMethod: "CREDIT_CARD",
      };
      const serialized = JSON.stringify(body);
      if (attempt.current?.body !== serialized) attempt.current = { body: serialized, key: crypto.randomUUID() };
      const order = await createOrder.mutateAsync({ body, idempotencyKey: attempt.current.key });
      attempt.current = null;

      await api.DELETE("/api/v1/cart").catch(() => undefined);
      queryClient.setQueryData(queryKeys.cart, (cart: object | undefined) =>
        cart ? { ...cart, items: [], itemCount: 0, subtotal: 0, total: 0 } : cart,
      );

      setStep("paying");
      try {
        await payOrder.mutateAsync({ orderId: order.id!, method: "CREDIT_CARD", paymentToken: values.paymentToken });
        return { order, paid: true };
      } catch (error) {
        return {
          order,
          paid: false,
          paymentError: error instanceof ApiError ? error.message : "The payment could not be completed.",
        };
      }
    } finally {
      setStep("idle");
    }
  }

  return { placeOrder, step };
}
