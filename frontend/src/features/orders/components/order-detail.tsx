"use client";

import { ArrowLeft, CheckCircle2, CreditCard, XCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PAYMENT_SCENARIOS, type PaymentScenario } from "@/features/checkout/schema";
import { errorMessage } from "@/shared/api/errors";
import type { Order } from "@/shared/api/types";
import { formatDate, formatMoney, humanize } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Select } from "@/shared/ui/form";
import { Card, EmptyState, Separator, Skeleton } from "@/shared/ui/primitives";
import { RetryButton } from "@/shared/ui/retry-button";
import { useCancelOrder, useOrder, usePayOrder } from "../hooks";
import { CANCELLABLE } from "../lib/status";
import { OrderProgress } from "./order-progress";
import { OrderStatusBadge } from "./order-status-badge";

export function OrderDetail({ id }: { id: string }) {
  const order = useOrder(id);
  const searchParams = useSearchParams();

  if (order.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (order.isError)
    return (
      <EmptyState
        title="This order could not be loaded"
        description={errorMessage(order.error)}
        action={<RetryButton onRetry={() => order.refetch()} />}
      />
    );

  const o = order.data;
  const justPlaced = searchParams.get("placed") === "1" && o.status !== "PENDING";

  return (
    <div>
      <Link href="/account/orders" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> All orders
      </Link>

      {justPlaced && (
        <div className="mt-6 flex items-start gap-3 rounded-2xl bg-success-soft p-5 text-success">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-medium">Thank you — your order is confirmed.</p>
            <p className="text-sm opacity-90">The payment went through and your items are reserved.</p>
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-semibold sm:text-3xl">{o.orderNumber}</h1>
          <p className="mt-1 text-sm text-muted">Placed {formatDate(o.createdAt, true)}</p>
        </div>
        <OrderStatusBadge status={o.status} />
      </div>

      <OrderProgress status={o.status} />

      <div className="mt-10 grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="grid gap-6">
          {o.status === "PENDING" && <PayPanel order={o} />}
          <Card className="p-6">
            <h2 className="font-semibold">Items</h2>
            <ul className="mt-4 divide-y">
              {(o.items ?? []).map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-4">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                    {item.productImage && <Image src={item.productImage} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{item.productName}</p>
                    <p className="text-sm text-muted">
                      {item.quantity} × {formatMoney(item.unitPrice, o.currency)}
                    </p>
                  </div>
                  <p className="tabular-nums">{formatMoney(item.total, o.currency)}</p>
                </li>
              ))}
            </ul>
          </Card>
          {CANCELLABLE.has(o.status ?? "") && <CancelPanel order={o} />}
        </div>

        <div className="grid h-fit gap-6">
          <Card className="p-6 text-sm">
            <h2 className="font-semibold">Summary</h2>
            <dl className="mt-4 space-y-2">
              <Row label="Subtotal" value={formatMoney(o.subtotal, o.currency)} />
              {(o.discountAmount ?? 0) > 0 && (
                <Row
                  label={`Discount${o.discountCode ? ` (${o.discountCode})` : ""}`}
                  value={`−${formatMoney(o.discountAmount, o.currency)}`}
                  className="text-success"
                />
              )}
              <Row label="Shipping" value={(o.shippingAmount ?? 0) > 0 ? formatMoney(o.shippingAmount, o.currency) : "Free"} />
              {(o.taxAmount ?? 0) > 0 && <Row label="Tax" value={formatMoney(o.taxAmount, o.currency)} />}
            </dl>
            <Separator className="my-4" />
            <Row label="Total" value={formatMoney(o.total, o.currency)} className="text-base font-semibold" />
          </Card>

          {o.payment && (
            <Card className="p-6 text-sm">
              <h2 className="font-semibold">Payment</h2>
              <dl className="mt-4 space-y-2">
                <Row label="Status" value={humanize(o.payment.status)} />
                <Row label="Method" value={humanize(o.payment.method)} />
                {o.payment.cardLastFour && <Row label="Card" value={`•••• ${o.payment.cardLastFour}`} />}
                {o.payment.processedAt && <Row label="Processed" value={formatDate(o.payment.processedAt, true)} />}
              </dl>
            </Card>
          )}

          {o.shippingAddress && (
            <Card className="p-6 text-sm">
              <h2 className="font-semibold">Shipping to</h2>
              <address className="mt-3 leading-relaxed text-muted not-italic">
                {o.shippingAddress.streetAddress}
                {o.shippingAddress.addressLine2 && <>, {o.shippingAddress.addressLine2}</>}
                <br />
                {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.postalCode}
                <br />
                {o.shippingAddress.country}
              </address>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between gap-4 ${className ?? ""}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}

function PayPanel({ order }: { order: Order }) {
  const pay = usePayOrder();
  const [token, setToken] = useState<PaymentScenario>("tok_visa");
  const failed = order.payment?.status === "FAILED";
  return (
    <Card className="border-warning/40 bg-warning-soft/40 p-6">
      <div className="flex items-start gap-3">
        {failed ? <XCircle className="mt-0.5 size-5 text-danger" /> : <CreditCard className="mt-0.5 size-5 text-warning" />}
        <div className="flex-1">
          <h2 className="font-semibold">{failed ? "Your payment didn't go through" : "Awaiting payment"}</h2>
          <p className="mt-1 text-sm text-muted">
            Your items are reserved for 30 minutes; an unpaid order is then cancelled automatically.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Select value={token} onChange={(e) => setToken(e.target.value as PaymentScenario)} className="h-10 w-auto rounded-full">
              {Object.entries(PAYMENT_SCENARIOS).map(([key, s]) => (
                <option key={key} value={key}>
                  {s.card} — {s.label}
                </option>
              ))}
            </Select>
            <Button
              loading={pay.isPending}
              onClick={() =>
                pay.mutate(
                  { orderId: order.id!, method: "CREDIT_CARD", paymentToken: token },
                  {
                    onSuccess: () => toast.success("Payment received — your order is confirmed"),
                    onError: (error) => toast.error(errorMessage(error)),
                  },
                )
              }
            >
              Pay {formatMoney(order.total, order.currency)}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function CancelPanel({ order }: { order: Order }) {
  const cancel = useCancelOrder();
  const [confirming, setConfirming] = useState(false);
  const paid = order.payment?.status === "COMPLETED";
  return (
    <Card className="p-6">
      <h2 className="font-semibold">Changed your mind?</h2>
      <p className="mt-1 text-sm text-muted">
        You can cancel until the order ships.{" "}
        {paid ? "The payment is refunded in full." : "Reserved items go back on the shelf."}
      </p>
      <div className="mt-4 flex gap-2">
        {confirming ? (
          <>
            <Button
              variant="danger"
              loading={cancel.isPending}
              onClick={() =>
                cancel.mutate(
                  { orderId: order.id!, reason: "Cancelled by the customer" },
                  {
                    onSuccess: () => {
                      toast.success(paid ? "Order cancelled and refunded" : "Order cancelled");
                      setConfirming(false);
                    },
                    onError: (error) => toast.error(errorMessage(error)),
                  },
                )
              }
            >
              Yes, cancel the order
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <Button variant="outline" onClick={() => setConfirming(true)}>
            Cancel order
          </Button>
        )}
      </div>
    </Card>
  );
}
