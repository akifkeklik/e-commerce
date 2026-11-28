import { z } from "zod";

/** Mirrors the API's AddressDto bean validation. */
export const addressSchema = z.object({
  streetAddress: z.string().trim().min(1, "Street address is required").max(255),
  addressLine2: z.string().trim().max(255).optional(),
  city: z.string().trim().min(1, "City is required").max(100),
  state: z.string().trim().min(1, "State or region is required").max(100),
  postalCode: z.string().trim().min(1, "Postal code is required").max(20),
  country: z.string().trim().min(1, "Country is required").max(100),
  phoneNumber: z.string().trim().max(20, "At most 20 characters").optional(),
});

/**
 * The simulated payment provider's test tokens (SimulatedPaymentGateway): anything else
 * is approved, these two are declined the way a real card network would.
 */
export const PAYMENT_SCENARIOS = {
  tok_visa: { label: "Approved", card: "Visa ending 4242" },
  tok_decline: { label: "Declined by the bank", card: "Card ending 0002" },
  tok_insufficient_funds: { label: "Insufficient funds", card: "Card ending 9995" },
} as const;
export type PaymentScenario = keyof typeof PAYMENT_SCENARIOS;

export const checkoutSchema = z.object({
  address: addressSchema,
  discountCode: z.string().trim().max(50).optional(),
  notes: z.string().trim().max(500).optional(),
  paymentToken: z.enum(Object.keys(PAYMENT_SCENARIOS) as [PaymentScenario, ...PaymentScenario[]]),
});

export type CheckoutValues = z.infer<typeof checkoutSchema>;
export type AddressValues = z.infer<typeof addressSchema>;
