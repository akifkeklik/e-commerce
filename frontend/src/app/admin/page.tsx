import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/features/admin/components/admin-dashboard";
import { Container, Skeleton } from "@/shared/ui/primitives";

export const metadata: Metadata = { title: "Store admin", robots: { index: false } };

export default function AdminPage() {
  return (
    <Container className="py-10">
      <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
        <AdminDashboard />
      </Suspense>
    </Container>
  );
}
