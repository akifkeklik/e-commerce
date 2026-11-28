"use client";

import { useMutation } from "@tanstack/react-query";
import { api, unwrap } from "@/shared/api/client";
import type { CreateProductRequest, Product } from "@/shared/api/types";

/** Creates a product (a draft) and, when asked, publishes it in the same step. */
export function useCreateProduct() {
  return useMutation({
    mutationFn: async ({ product, publish }: { product: CreateProductRequest; publish: boolean }) => {
      const created = await unwrap<Product>(api.POST("/api/v1/products", { body: product }));
      if (!publish || !created.id) return created;
      return unwrap<Product>(api.POST("/api/v1/products/{id}/publish", { params: { path: { id: created.id } } }));
    },
  });
}

export function useUpdateStock() {
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      api.PATCH("/api/v1/products/{id}/stock", { params: { path: { id: productId }, query: { quantity } } }),
  });
}
