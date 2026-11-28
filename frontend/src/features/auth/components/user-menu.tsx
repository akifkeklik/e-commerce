"use client";

import { LayoutDashboard, LogOut, Package, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/primitives";
import { useLogout, useSession } from "../hooks";

const item =
  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-surface-muted [&_svg]:size-4 [&_svg]:text-muted";

export function UserMenu() {
  const { user, isLoading, canSell } = useSession();
  const logout = useLogout();
  const router = useRouter();

  if (isLoading) return <Skeleton className="size-10 rounded-full" />;

  if (!user) {
    return (
      <Button asChild size="sm" className="ml-1">
        <Link href="/login">Sign in</Link>
      </Button>
    );
  }

  const initials = `${user.firstName?.[0] ?? user.username?.[0] ?? "?"}${user.lastName?.[0] ?? ""}`.toUpperCase();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="ml-1 grid size-9 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
        aria-label="Account menu"
      >
        {initials}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 w-60 rounded-2xl border bg-surface p-1.5 shadow-xl shadow-black/5"
        >
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">
              {[user.firstName, user.lastName].filter(Boolean).join(" ") || user.username}
            </p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild className={item}>
            <Link href="/account">
              <User /> Profile
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item asChild className={item}>
            <Link href="/account/orders">
              <Package /> Orders
            </Link>
          </DropdownMenu.Item>
          {canSell && (
            <DropdownMenu.Item asChild className={item}>
              <Link href="/admin">
                <LayoutDashboard /> Store admin
              </Link>
            </DropdownMenu.Item>
          )}
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item
            className={item}
            onSelect={() =>
              logout.mutate(undefined, {
                onSuccess: () => {
                  toast.success("Signed out");
                  router.push("/");
                },
              })
            }
          >
            <LogOut /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
