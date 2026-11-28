"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CreditCard, Lock, ShoppingBag, Tag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useCart } from "@/features/cart/hooks";
import { ApiError, errorMessage } from "@/shared/api/errors";
import { site } from "@/shared/config/site";
import { cn } from "@/shared/lib/cn";
import { formatMoney } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Field, Input, Textarea } from "@/shared/ui/form";
import { Card, EmptyState, Separator, Skeleton } from "@/shared/ui/primitives";
import { PAYMENT_SCENARIOS, checkoutSchema, type AddressValues, type CheckoutValues, type PaymentScenario } from "../schema";
import { usePlaceOrder } from "../use-place-order";

const ADDRESS_STORAGE_KEY = "mercato:last-address";

function loadAddress(): Partial<AddressValues> | undefined {
  try {
    const raw = window.localStorage.getItem(ADDRESS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AddressValues>) : undefined;
  } catch {
    return undefined;
  }
}

function saveAddress(address: AddressValues) {
  try {
    window.localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(address));
  } catch {
    // Private mode or storage disabled: remembering the address is only a convenience.
  }
}

export function CheckoutForm() {
  const cart = useCart();
  const router = useRouter();
  const { placeOrder, step } = usePlaceOrder();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    setError,
    getValues,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { paymentToken: "tok_visa", address: { country: "United States" } },
  });

  useEffect(() => {
    const saved = loadAddress();
    if (saved) reset({ ...getValues(), address: { ...getValues().address, ...saved } });
  }, [reset, getValues]);

  const items = cart.data?.items ?? [];
  const paymentToken = useWatch({ control, name: "paymentToken" });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    saveAddress(values.address);
    try {
      const result = await placeOrder(items, values);
      if (result.paid) {
        toast.success(`Order ${result.order.orderNumber} placed`);
        router.push(`/account/orders/${result.order.id}?placed=1`);
      } else {
        toast.error(result.paymentError);
        router.push(`/account/orders/${result.order.id}?payment=failed`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        for (const [field, message] of Object.entries(error.details)) {
          const name = field.replace(/^shippingAddress\./, "address.");
          if (name.startsWith("address.")) setError(name as `address.${keyof AddressValues}`, { message });
        }
        if (/discount/i.test(error.message)) {
          setError("discountCode", { message: error.message });
          return;
        }
      }
      setFormError(errorMessage(error));
    }
  });

  if (cart.isPending) return <Skeleton className="mt-8 h-96 rounded-2xl" />;
  if (items.length === 0) {
    return (
      <EmptyState
        className="mt-10"
        icon={<ShoppingBag />}
        title="Nothing to check out"
        description="Your cart is empty."
        action={
          <Button asChild>
            <Link href="/products">Browse products</Link>
          </Button>
        }
      />
    );
  }

  const busy = step !== "idle";
  const a = errors.address;

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
      <div className="grid gap-10">
        <section aria-labelledby="shipping-title">
          <h2 id="shipping-title" className="text-lg font-semibold">
            Shipping address
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Street address" error={a?.streetAddress?.message} className="sm:col-span-2">
              {(p) => <Input {...p} autoComplete="address-line1" {...register("address.streetAddress")} />}
            </Field>
            <Field label="Apartment, suite (optional)" error={a?.addressLine2?.message} className="sm:col-span-2">
              {(p) => <Input {...p} autoComplete="address-line2" {...register("address.addressLine2")} />}
            </Field>
            <Field label="City" error={a?.city?.message}>
              {(p) => <Input {...p} autoComplete="address-level2" {...register("address.city")} />}
            </Field>
            <Field label="State / region" error={a?.state?.message}>
              {(p) => <Input {...p} autoComplete="address-level1" {...register("address.state")} />}
            </Field>
            <Field label="Postal code" error={a?.postalCode?.message}>
              {(p) => <Input {...p} autoComplete="postal-code" {...register("address.postalCode")} />}
            </Field>
            <Field label="Country" error={a?.country?.message}>
              {(p) => <Input {...p} autoComplete="country-name" {...register("address.country")} />}
            </Field>
            <Field label="Phone (optional)" error={a?.phoneNumber?.message} className="sm:col-span-2">
              {(p) => <Input {...p} type="tel" autoComplete="tel" {...register("address.phoneNumber")} />}
            </Field>
          </div>
        </section>

        <section aria-labelledby="payment-title">
          <h2 id="payment-title" className="flex items-center gap-2 text-lg font-semibold">
            Payment <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">Simulated</span>
          </h2>
          <p className="mt-1 text-sm text-muted">
            No real card is charged. Pick how the test card should behave to see each outcome.
          </p>
          <div className="mt-5 grid gap-3" role="radiogroup" aria-label="Test card">
            {(Object.entries(PAYMENT_SCENARIOS) as [PaymentScenario, (typeof PAYMENT_SCENARIOS)[PaymentScenario]][]).map(
              ([token, scenario]) => (
                <label
                  key={token}
                  className={cn(
                    "flex cursor-pointer items-center gap-4 rounded-2xl border bg-surface p-4 transition-colors",
                    paymentToken === token ? "border-primary ring-1 ring-primary" : "hover:border-foreground/30",
                  )}
                >
                  <input
                    type="radio"
                    value={token}
                    className="sr-only"
                    checked={paymentToken === token}
                    onChange={() => setValue("paymentToken", token)}
                  />
                  <CreditCard className="size-5 text-muted" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium">{scenario.card}</span>
                    <span className="block text-xs text-muted">{scenario.label}</span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "size-4 rounded-full border-2",
                      paymentToken === token ? "border-[5px] border-primary" : "border-border",
                    )}
                  />
                </label>
              ),
            )}
          </div>
        </section>

        <Field label="Order notes (optional)" error={errors.notes?.message}>
          {(p) => <Textarea {...p} className="min-h-20" placeholder="Delivery instructions…" {...register("notes")} />}
        </Field>
      </div>

      <Card className="h-fit p-6 lg:sticky lg:top-24">
        <h2 className="font-semibold">Your order</h2>
        <ul className="mt-5 space-y-4">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 text-sm">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface-muted">
                {item.productImage && <Image src={item.productImage} alt="" fill sizes="56px" className="object-cover" />}
                <span className="absolute -top-0 -right-0 grid size-5 place-items-center rounded-bl-lg bg-primary text-[10px] font-semibold text-primary-foreground">
                  {item.quantity}
                </span>
              </div>
              <span className="min-w-0 flex-1 truncate">{item.productName}</span>
              <span className="tabular-nums">{formatMoney(item.total)}</span>
            </li>
          ))}
        </ul>
        <Separator className="my-5" />
        <Field
          label="Discount code"
          error={errors.discountCode?.message}
          hint={
            <>
              Try{" "}
              {site.discountCodes.map((d, i) => (
                <span key={d.code}>
                  {i > 0 && " or "}
                  <button type="button" className="font-mono text-foreground underline underline-offset-2" onClick={() => setValue("discountCode", d.code)}>
                    {d.code}
                  </button>
                </span>
              ))}
            </>
          }
        >
          {(p) => (
            <div className="relative">
              <Tag className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
              <Input {...p} className="pl-10 font-mono uppercase" {...register("discountCode")} />
            </div>
          )}
        </Field>
        <dl className="mt-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(cart.data?.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Shipping</dt>
            <dd className="text-success">Free</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">The discount is checked and applied by the store when you place the order.</p>
        {formError && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <Button type="submit" size="lg" className="mt-6 w-full" loading={busy}>
          {!busy && <Lock />}
          {step === "ordering" ? "Reserving your items…" : step === "paying" ? "Processing payment…" : "Place order"}
        </Button>
      </Card>
    </form>
  );
}
