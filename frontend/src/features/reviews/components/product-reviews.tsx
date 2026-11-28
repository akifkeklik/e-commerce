"use client";

import { BadgeCheck, MessageSquareText, ThumbsUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/features/auth/hooks";
import { errorMessage } from "@/shared/api/errors";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { EmptyState, Skeleton } from "@/shared/ui/primitives";
import { Rating } from "@/shared/ui/rating";
import { useMarkHelpful, useProductReviews } from "../hooks";
import { ReviewForm } from "./review-form";

export function ProductReviews({
  productId,
  averageRating,
  reviewCount,
}: {
  productId: string;
  averageRating: number;
  reviewCount: number;
}) {
  const [page, setPage] = useState(0);
  const [writing, setWriting] = useState(false);
  const { isSignedIn } = useSession();
  const reviews = useProductReviews(productId, page);
  const helpful = useMarkHelpful(productId);

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="mt-24 scroll-mt-24 border-t pt-12">
      <div className="grid gap-10 lg:grid-cols-[18rem_1fr]">
        <div>
          <h2 id="reviews-title" className="font-display text-3xl tracking-tight">
            Reviews
          </h2>
          {reviewCount > 0 && (
            <div className="mt-4">
              <p className="text-5xl font-semibold tabular-nums">{averageRating.toFixed(1)}</p>
              <Rating value={averageRating} size="md" className="mt-2" />
              <p className="mt-1 text-sm text-muted">Based on {reviewCount} reviews</p>
            </div>
          )}
          <div className="mt-6">
            {isSignedIn ? (
              !writing && (
                <Button variant="outline" onClick={() => setWriting(true)}>
                  Write a review
                </Button>
              )
            ) : (
              <p className="text-sm text-muted">
                <Link href="/login" className="text-foreground underline underline-offset-2">
                  Sign in
                </Link>{" "}
                to write a review.
              </p>
            )}
          </div>
        </div>

        <div>
          {writing && <ReviewForm productId={productId} onDone={() => setWriting(false)} />}

          {reviews.isPending ? (
            <div className="space-y-6">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ))}
            </div>
          ) : reviews.isError ? (
            <p className="text-sm text-muted">Reviews could not be loaded right now.</p>
          ) : (reviews.data.content?.length ?? 0) === 0 ? (
            !writing && (
              <EmptyState
                icon={<MessageSquareText />}
                title="No reviews yet"
                description="Bought this? Tell other shoppers what you think."
              />
            )
          ) : (
            <>
              <ul className="divide-y">
                {reviews.data.content!.map((review) => (
                  <li key={review.id} className="py-6 first:pt-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Rating value={review.rating ?? 0} />
                      {review.title && <p className="font-medium">{review.title}</p>}
                    </div>
                    {review.comment && <p className="mt-2 leading-relaxed text-muted">{review.comment}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                      <span className="font-medium text-foreground">{review.author}</span>
                      {review.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-success">
                          <BadgeCheck className="size-3.5" /> Verified purchase
                        </span>
                      )}
                      <span>{formatDate(review.createdAt)}</span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-surface-muted hover:text-foreground disabled:opacity-50"
                        disabled={!isSignedIn || helpful.isPending}
                        title={isSignedIn ? "Mark as helpful" : "Sign in to vote"}
                        onClick={() =>
                          helpful.mutate(review.id!, {
                            onSuccess: () => toast.success("Thanks for the feedback"),
                            onError: (error) => toast.error(errorMessage(error)),
                          })
                        }
                      >
                        <ThumbsUp className="size-3.5" /> Helpful ({review.helpfulCount ?? 0})
                      </button>
                    </div>
                    {review.adminResponse && (
                      <p className="mt-3 rounded-xl bg-surface-muted p-3 text-sm">
                        <span className="font-medium">Store reply: </span>
                        {review.adminResponse}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {(reviews.data.totalPages ?? 1) > 1 && (
                <div className="mt-6 flex items-center gap-3">
                  <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                    Newer
                  </Button>
                  <span className="text-sm text-muted tabular-nums">
                    {page + 1} / {reviews.data.totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page + 1 >= (reviews.data.totalPages ?? 1)}
                    onClick={() => setPage(page + 1)}
                  >
                    Older
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
