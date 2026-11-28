/**
 * Domain types, generated from the API's OpenAPI document (npm run api:types).
 * springdoc marks every field optional, so these aliases are the single place the
 * storefront names them; components never reach into the generated file directly.
 */
import type { components } from "./schema";

type Schemas = components["schemas"];

export type Product = Schemas["ProductDto"];
export type ProductImage = Schemas["ImageDto"];
export type Category = Schemas["CategoryDto"];
export type ProductPage = Schemas["PagedResponseProductDto"];
export type CreateProductRequest = Schemas["CreateProductRequest"];

export type Cart = Schemas["CartDto"];
export type CartItem = Schemas["CartItemDto"];

export type Address = Schemas["AddressDto"];
export type CreateOrderRequest = Schemas["CreateOrderRequest"];
export type Order = Schemas["OrderDto"];
export type OrderItem = Schemas["OrderItemDto"];
export type OrderPage = Schemas["PagedResponseOrderDto"];
export type Payment = Schemas["PaymentDto"];
export type PaymentMethod = NonNullable<Schemas["PayOrderRequest"]["method"]>;

export type Review = Schemas["ReviewDto"];
export type ReviewPage = Schemas["PagedReviewResponse"];
export type CreateReviewRequest = Schemas["CreateReviewRequest"];

export type AuthResponse = Schemas["AuthResponse"];
export type SessionUser = Schemas["UserDto"];
export type UserProfile = Schemas["UserProfileDto"];
export type UpdateProfileRequest = Schemas["UpdateProfileRequest"];
export type LoginRequest = Schemas["LoginRequest"];
export type RegisterRequest = Schemas["RegisterRequest"];

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REFUNDED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The backend's error body (GlobalExceptionHandler.ErrorResponse). */
export type ApiErrorBody = {
  status?: number;
  error?: string;
  message?: string;
  details?: Record<string, string> | null;
};
