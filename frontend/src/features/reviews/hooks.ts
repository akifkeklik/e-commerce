"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, unwrap } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { CreateReviewRequest, Review, ReviewPage } from "@/shared/api/types";

export function useProductReviews(productId: string, page: number) {
  return useQuery({
    queryKey: queryKeys.reviews.product(productId, page),
    queryFn: () =>
      unwrap<ReviewPage>(
        api.GET("/api/v1/reviews/product/{productId}", { params: { path: { productId }, query: { page, size: 5 } } }),
      ),
    placeholderData: keepPreviousData,
  });
}

/** New reviews wait for moderation, so they do not appear in the list straight away. */
export function useCreateReview() {
  return useMutation({
    mutationFn: (body: CreateReviewRequest) => unwrap<Review>(api.POST("/api/v1/reviews", { body })),
  });
}

export function useMarkHelpful(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: string) => api.POST("/api/v1/reviews/{id}/helpful", { params: { path: { id: reviewId } } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.reviews.productAll(productId) }),
  });
}

/* Admin moderation */

export function usePendingReviews() {
  return useQuery({
    queryKey: queryKeys.reviews.pending,
    queryFn: () => unwrap<Review[]>(api.GET("/api/v1/reviews/pending", { params: { query: { page: 0, size: 50 } } })),
  });
}

export function useModerateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      decision === "approve"
        ? unwrap<Review>(api.POST("/api/v1/reviews/{id}/approve", { params: { path: { id } } }))
        : unwrap<Review>(api.POST("/api/v1/reviews/{id}/reject", { params: { path: { id } } })),
    onSuccess: (_, { id }) => {
      queryClient.setQueryData<Review[]>(queryKeys.reviews.pending, (reviews) => reviews?.filter((r) => r.id !== id));
    },
  });
}
