"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { errorMessage } from "@/shared/api/errors";
import { formatDate, humanize } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/form";
import { Badge, Card, Skeleton } from "@/shared/ui/primitives";
import { RetryButton } from "@/shared/ui/retry-button";
import { useProfile, useUpdateProfile } from "../hooks";

const schema = z.object({
  firstName: z.string().trim().max(50),
  lastName: z.string().trim().max(50),
  phoneNumber: z.string().trim().max(20, "At most 20 characters"),
});
type Values = z.infer<typeof schema>;

export function ProfileForm() {
  const profile = useProfile();
  const update = useUpdateProfile();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (profile.data) {
      reset({
        firstName: profile.data.firstName ?? "",
        lastName: profile.data.lastName ?? "",
        phoneNumber: profile.data.phoneNumber ?? "",
      });
    }
  }, [profile.data, reset]);

  if (profile.isPending) return <Skeleton className="mt-8 h-80 rounded-2xl" />;
  if (profile.isError)
    return (
      <div className="mt-8">
        <p className="mb-4 text-muted">{errorMessage(profile.error)}</p>
        <RetryButton onRetry={() => profile.refetch()} />
      </div>
    );

  const p = profile.data;
  const onSubmit = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: () => toast.success("Profile saved"),
      onError: (error) => toast.error(errorMessage(error)),
    }),
  );

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_18rem]">
      <Card className="p-6">
        <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" error={errors.firstName?.message}>
            {(props) => <Input {...props} autoComplete="given-name" {...register("firstName")} />}
          </Field>
          <Field label="Last name" error={errors.lastName?.message}>
            {(props) => <Input {...props} autoComplete="family-name" {...register("lastName")} />}
          </Field>
          <Field label="Phone" error={errors.phoneNumber?.message} className="sm:col-span-2">
            {(props) => <Input {...props} type="tel" autoComplete="tel" {...register("phoneNumber")} />}
          </Field>
          <div className="sm:col-span-2">
            <Button type="submit" loading={update.isPending} disabled={!isDirty}>
              Save changes
            </Button>
          </div>
        </form>
      </Card>
      <Card className="h-fit p-6 text-sm">
        <dl className="grid gap-4">
          <div>
            <dt className="text-muted">Username</dt>
            <dd className="mt-0.5 font-medium">{p.username}</dd>
          </div>
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="mt-0.5 font-medium break-all">{p.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Role</dt>
            <dd className="mt-1">
              <Badge tone="accent">{humanize(p.role)}</Badge>
            </dd>
          </div>
          {p.createdAt && (
            <div>
              <dt className="text-muted">Member since</dt>
              <dd className="mt-0.5 font-medium">{formatDate(p.createdAt)}</dd>
            </div>
          )}
        </dl>
      </Card>
    </div>
  );
}
