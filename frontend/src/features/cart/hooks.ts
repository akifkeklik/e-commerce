"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/features/auth/hooks";
import { api, unwrap } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { Cart } from "@/shared/api/types";

/**
 * The cart lives on the server (one per signed-in user), so it follows the shopper across
 * devices and every price and stock figure comes from the API.
 */
export function useCart() {
  const { isSignedIn } = useSession();
  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: () => unwrap<Cart>(api.GET("/api/v1/cart")),
    enabled: isSignedIn,
  });
}

function useCartMutation<TVariables>(mutationFn: (variables: TVariables) => Promise<Cart | undefined>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (cart) => {
      if (cart) queryClient.setQueryData(queryKeys.cart, cart);
      else queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
  });
}

export function useAddToCart() {
  return useCartMutation((item: { productId: string; quantity: number }) =>
    unwrap<Cart>(api.POST("/api/v1/cart/items", { body: item })),
  );
}

export function useUpdateCartItem() {
  return useCartMutation(({ itemId, quantity }: { itemId: string; quantity: number }) =>
    unwrap<Cart>(
      api.PUT("/api/v1/cart/items/{itemId}", { params: { path: { itemId }, query: { quantity } } }),
    ),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: string) =>
    unwrap<Cart>(api.DELETE("/api/v1/cart/items/{itemId}", { params: { path: { itemId } } })),
  );
}

export function useClearCart() {
  return useCartMutation(async () => {
    await api.DELETE("/api/v1/cart");
    return undefined;
  });
}
