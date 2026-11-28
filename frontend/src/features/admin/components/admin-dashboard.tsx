"use client";

import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Tabs } from "radix-ui";
import { useSession } from "@/features/auth/hooks";
import { Button } from "@/shared/ui/button";
import { EmptyState, PageHeader, Skeleton } from "@/shared/ui/primitives";
import { OrderDesk } from "./order-desk";
import { ProductManager } from "./product-manager";
import { ReviewQueue } from "./review-queue";

const trigger =
  "rounded-full px-4 py-2 text-sm text-muted transition-colors hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground";

/**
 * The store back office. The role check here only decides what to show; every action is
 * authorized again by the API (@PreAuthorize on the endpoints).
 */
export function AdminDashboard() {
  const { user, isLoading, isAdmin, canSell } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const tab = useSearchParams().get("tab") ?? "products";

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (!user || !canSell) {
    return (
      <EmptyState
        icon={<ShieldAlert />}
        title="Staff only"
        description="The back office is for store admins and sellers. The public demo account is a shopper."
        action={
          <Button asChild variant="outline">
            <Link href="/">Back to the store</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <PageHeader eyebrow="Back office" title="Store admin" description="Manage the catalogue, moderate reviews and move orders along." />
      <Tabs.Root value={tab} onValueChange={(value) => router.replace(`${pathname}?tab=${value}`, { scroll: false })} className="mt-8">
        <Tabs.List aria-label="Admin sections" className="flex flex-wrap gap-2">
          <Tabs.Trigger value="products" className={trigger}>
            Products
          </Tabs.Trigger>
          {isAdmin && (
            <>
              <Tabs.Trigger value="reviews" className={trigger}>
                Review queue
              </Tabs.Trigger>
              <Tabs.Trigger value="orders" className={trigger}>
                Orders
              </Tabs.Trigger>
            </>
          )}
        </Tabs.List>
        <Tabs.Content value="products" className="mt-8">
          <ProductManager />
        </Tabs.Content>
        {isAdmin && (
          <>
            <Tabs.Content value="reviews" className="mt-8">
              <ReviewQueue />
            </Tabs.Content>
            <Tabs.Content value="orders" className="mt-8">
              <OrderDesk />
            </Tabs.Content>
          </>
        )}
      </Tabs.Root>
    </>
  );
}
