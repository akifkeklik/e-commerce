/** Every TanStack Query key in one place, so invalidation never misses a spelling. */
export const queryKeys = {
  session: ["session"] as const,
  cart: ["cart"] as const,
  profile: ["profile"] as const,
  orders: {
    all: ["orders"] as const,
    list: (page: number) => ["orders", "list", page] as const,
    detail: (id: string) => ["orders", "detail", id] as const,
    byNumber: (orderNumber: string) => ["orders", "number", orderNumber] as const,
  },
  reviews: {
    product: (productId: string, page: number) => ["reviews", "product", productId, page] as const,
    productAll: (productId: string) => ["reviews", "product", productId] as const,
    pending: ["reviews", "pending"] as const,
  },
};
