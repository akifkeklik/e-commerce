"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { errorMessage } from "@/shared/api/errors";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Field, Input, Textarea } from "@/shared/ui/form";
import { useCreateReview } from "../hooks";

const schema = z.object({
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().max(200).optional(),
  comment: z.string().trim().min(10, "A few more words, please (10+ characters)").max(2000),
});
type Values = z.infer<typeof schema>;

export function ReviewForm({ productId, onDone }: { productId: string; onDone: () => void }) {
  const createReview = useCreateReview();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { rating: 0, title: "", comment: "" } });

  const onSubmit = handleSubmit((values) =>
    createReview.mutate(
      { productId, ...values },
      {
        onSuccess: () => {
          toast.success("Thanks! Your review will appear once it's approved.");
          onDone();
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    ),
  );

  return (
    <form onSubmit={onSubmit} className="mb-10 grid gap-4 rounded-2xl border bg-surface p-6" noValidate>
      <Controller
        control={control}
        name="rating"
        render={({ field }) => (
          <fieldset>
            <legend className="text-sm font-medium">Your rating</legend>
            <div className="mt-2 flex gap-1" role="radiogroup">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={field.value === value}
                  aria-label={`${value} star${value > 1 ? "s" : ""}`}
                  onClick={() => field.onChange(value)}
                  className="rounded-md p-0.5"
                >
                  <Star
                    className={cn("size-7 transition-colors", value <= field.value ? "text-star" : "text-border")}
                    fill="currentColor"
                    strokeWidth={0}
                  />
                </button>
              ))}
            </div>
            {errors.rating && <p className="mt-1 text-xs text-danger">{errors.rating.message}</p>}
          </fieldset>
        )}
      />
      <Field label="Title (optional)" error={errors.title?.message}>
        {(props) => <Input {...props} {...register("title")} />}
      </Field>
      <Field label="Review" error={errors.comment?.message}>
        {(props) => <Textarea {...props} {...register("comment")} />}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" loading={createReview.isPending}>
          Submit review
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
