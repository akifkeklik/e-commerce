import type { BadgeTone } from "@/shared/ui/primitives";

/** Mirrors Order.isCancellable() in the API. */
export const CANCELLABLE = new Set(["PENDING", "CONFIRMED", "PROCESSING"]);

export const STATUS_TONE: Record<string, BadgeTone> = {
  PENDING: "warning",
  CONFIRMED: "accent",
  PROCESSING: "accent",
  SHIPPED: "accent",
  OUT_FOR_DELIVERY: "accent",
  DELIVERED: "success",
  CANCELLED: "neutral",
  REFUNDED: "neutral",
  FAILED: "danger",
  RETURNED: "neutral",
  RETURN_REQUESTED: "warning",
};

/** The happy path an order moves along, for the progress tracker. */
export const FULFILMENT_STEPS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export function fulfilmentIndex(status: string | undefined): number {
  if (status === "OUT_FOR_DELIVERY") return FULFILMENT_STEPS.indexOf("SHIPPED");
  return FULFILMENT_STEPS.indexOf(status as (typeof FULFILMENT_STEPS)[number]);
}
