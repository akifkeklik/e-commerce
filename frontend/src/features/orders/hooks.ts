"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { CreateOrderRequest, Order, OrderPage, OrderStatus, Payment, PaymentMethod } from "@/shared/api/types";

export function useOrders(page: number) {
  return useQuery({
    queryKey: queryKeys.orders.list(page),
    queryFn: () => unwrap<OrderPage>(api.GET("/api/v1/orders", { params: { query: { page, size: 10 } } })),
    placeholderData: keepPreviousData,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => unwrap<Order>(api.GET("/api/v1/orders/{id}", { params: { path: { id } } })),
  });
}

function useOrderMutation<TVariables, TResult>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.orders.all }),
  });
}

export function useCreateOrder() {
  return useOrderMutation(({ body, idempotencyKey }: { body: CreateOrderRequest; idempotencyKey: string }) =>
    unwrap<Order>(api.POST("/api/v1/orders", { body, params: { header: { "Idempotency-Key": idempotencyKey } } })),
  );
}

export function usePayOrder() {
  return useOrderMutation(
    ({ orderId, method, paymentToken }: { orderId: string; method: PaymentMethod; paymentToken?: string }) =>
      unwrap<Payment>(
        api.POST("/api/v1/orders/{id}/payments", { params: { path: { id: orderId } }, body: { method, paymentToken } }),
      ),
  );
}

export function useCancelOrder() {
  return useOrderMutation(({ orderId, reason }: { orderId: string; reason?: string }) =>
    unwrap<Order>(api.POST("/api/v1/orders/{id}/cancel", { params: { path: { id: orderId }, query: { reason } } })),
  );
}

/* Admin */

export function useOrderByNumber(orderNumber: string | null) {
  return useQuery({
    queryKey: queryKeys.orders.byNumber(orderNumber ?? ""),
    queryFn: () =>
      unwrap<Order>(api.GET("/api/v1/orders/number/{orderNumber}", { params: { path: { orderNumber: orderNumber! } } })),
    enabled: !!orderNumber,
    retry: false,
  });
}

export function useUpdateOrderStatus() {
  return useOrderMutation(({ orderId, status }: { orderId: string; status: OrderStatus }) =>
    unwrap<Order>(api.PATCH("/api/v1/orders/{id}/status", { params: { path: { id: orderId }, query: { status } } })),
  );
}
