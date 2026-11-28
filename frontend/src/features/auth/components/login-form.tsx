"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { errorMessage } from "@/shared/api/errors";
import { site } from "@/shared/config/site";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/form";
import { useLogin } from "../hooks";
import { safeNextPath } from "../lib/redirect";

const schema = z.object({
  usernameOrEmail: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const router = useRouter();
  const next = safeNextPath(useSearchParams().get("next"));
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  function signIn(values: Values) {
    login.mutate(values, {
      onSuccess: ({ user }) => {
        toast.success(`Welcome back, ${user?.firstName ?? user?.username}`);
        router.replace(next);
        router.refresh();
      },
    });
  }

  return (
    <div className="grid gap-6">
      <Button
        type="button"
        variant="accent"
        size="lg"
        className="w-full"
        loading={login.isPending}
        onClick={() => signIn({ usernameOrEmail: site.demo.username, password: site.demo.password })}
      >
        {!login.isPending && <Sparkles />} Continue with the demo account
      </Button>

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" /> or sign in <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit(signIn)} className="grid gap-4" noValidate>
        <Field label="Username or email" error={errors.usernameOrEmail?.message}>
          {(props) => <Input {...props} autoComplete="username" {...register("usernameOrEmail")} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(props) => <Input {...props} type="password" autoComplete="current-password" {...register("password")} />}
        </Field>
        {login.isError && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
            {errorMessage(login.error)}
          </p>
        )}
        <Button type="submit" size="lg" variant="outline" loading={login.isPending}>
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/register?next=${encodeURIComponent(next)}`} className="text-foreground underline underline-offset-2">
          Create an account
        </Link>
      </p>
    </div>
  );
}
