"use client";

import { Check, Inbox, X } from "lucide-react";
import { toast } from "sonner";
import { useModerateReview, usePendingReviews } from "@/features/reviews/hooks";
import { errorMessage } from "@/shared/api/errors";
import { formatDate } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card, EmptyState, Skeleton } from "@/shared/ui/primitives";
import { Rating } from "@/shared/ui/rating";

export function ReviewQueue() {
  const pending = usePendingReviews();
  const moderate = useModerateReview();

  if (pending.isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (pending.isError) return <p className="text-sm text-muted">{errorMessage(pending.error)}</p>;
  if (pending.data.length === 0)
    return <EmptyState icon={<Inbox />} title="Inbox zero" description="No reviews are waiting for moderation." />;

  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {pending.data.map((review) => {
        const busy = moderate.isPending && moderate.variables?.id === review.id;
        const decide = (decision: "approve" | "reject") =>
          moderate.mutate(
            { id: review.id!, decision },
            {
              onSuccess: () => toast.success(decision === "approve" ? "Review published" : "Review rejected"),
              onError: (error) => toast.error(errorMessage(error)),
            },
          );
        return (
          <li key={review.id}>
            <Card className="flex h-full flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <Rating value={review.rating ?? 0} />
                <span className="text-xs text-muted">{formatDate(review.createdAt)}</span>
              </div>
              {review.title && <p className="mt-3 font-medium">{review.title}</p>}
              <p className="mt-1 flex-1 text-sm text-muted">{review.comment}</p>
              <p className="mt-3 text-xs text-muted">by {review.author}</p>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="accent" disabled={busy} onClick={() => decide("approve")}>
                  <Check /> Approve
                </Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => decide("reject")}>
                  <X /> Reject
                </Button>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
