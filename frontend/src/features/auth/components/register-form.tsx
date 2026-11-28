"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError, errorMessage } from "@/shared/api/errors";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/form";
import { useRegister } from "../hooks";
import { safeNextPath } from "../lib/redirect";

/** Mirrors RegisterRequest's bean validation, so most mistakes are caught before a round trip. */
const schema = z.object({
  firstName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().max(50).optional(),
  username: z.string().trim().min(3, "At least 3 characters").max(50, "At most 50 characters"),
  email: z.email("Enter a valid email").max(100),
  password: z.string().min(8, "At least 8 characters").max(100),
});
type Values = z.infer<typeof schema>;

export function RegisterForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit((values) =>
    registerUser.mutate(values, {
      onSuccess: () => {
        toast.success("Account created — welcome to Mercato");
        router.replace(next);
        router.refresh();
      },
      onError: (error) => {
        if (error instanceof ApiError) {
          for (const [field, message] of Object.entries(error.details)) {
            if (field in schema.shape) setError(field as keyof Values, { message });
          }
        }
      },
    }),
  );

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" error={errors.firstName?.message}>
          {(props) => <Input {...props} autoComplete="given-name" {...register("firstName")} />}
        </Field>
        <Field label="Last name" error={errors.lastName?.message}>
          {(props) => <Input {...props} autoComplete="family-name" {...register("lastName")} />}
        </Field>
      </div>
      <Field label="Username" error={errors.username?.message}>
        {(props) => <Input {...props} autoComplete="username" {...register("username")} />}
      </Field>
      <Field label="Email" error={errors.email?.message}>
        {(props) => <Input {...props} type="email" autoComplete="email" {...register("email")} />}
      </Field>
      <Field label="Password" error={errors.password?.message} hint="At least 8 characters.">
        {(props) => <Input {...props} type="password" autoComplete="new-password" {...register("password")} />}
      </Field>
      {registerUser.isError && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {errorMessage(registerUser.error)}
        </p>
      )}
      <Button type="submit" size="lg" loading={registerUser.isPending}>
        Create account
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={`/login?next=${encodeURIComponent(next)}`} className="text-foreground underline underline-offset-2">
          Sign in
        </Link>
      </p>
    </form>
  );
}
