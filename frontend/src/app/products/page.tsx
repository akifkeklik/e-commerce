import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PackageSearch } from "lucide-react";
import { CatalogUnavailable } from "@/features/catalog/components/catalog-unavailable";
import { Pagination } from "@/features/catalog/components/pagination";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { SortSelect } from "@/features/catalog/components/sort-select";
import { catalogHref, parseCatalogParams, type CatalogParams } from "@/features/catalog/lib/params";
import { getCategories, getProducts } from "@/features/catalog/server/queries";
import { cn } from "@/shared/lib/cn";
import { pluralize } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Container, EmptyState, Skeleton } from "@/shared/ui/primitives";

export const metadata: Metadata = { title: "Shop" };

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Container className="py-10">
      <Suspense fallback={<CatalogSkeleton />}>
        <Catalog searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Catalog({ searchParams }: Pick<PageProps<"/products">, "searchParams">) {
  const params = parseCatalogParams(await searchParams);
  const categories = await getCategories();
  if (!categories.ok) return <CatalogUnavailable />;

  const category = categories.data.find((c) => c.slug === params.category);
  const result = await getProducts({
    page: params.page,
    sort: params.sort,
    categoryId: category?.id,
    query: params.q,
  });

  const title = params.q ? `Results for “${params.q}”` : (category?.name ?? "All products");
  const description = params.q ? undefined : (category?.description ?? "Everything in the store, in one place.");

  return (
    <>
      <div className="border-b pb-8">
        <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-muted">{description}</p>}
      </div>

      <div className="sticky top-16 z-30 -mx-4 flex flex-wrap items-center gap-3 bg-background/85 px-4 py-4 backdrop-blur-lg sm:mx-0 sm:px-0">
        <nav aria-label="Categories" className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 pb-1 sm:pb-0">
          <CategoryChip href={catalogHref({ ...params, category: undefined, q: undefined, page: 0 })} active={!category && !params.q}>
            All
          </CategoryChip>
          {categories.data.map((c) => (
            <CategoryChip
              key={c.id}
              href={catalogHref({ ...params, category: c.slug, q: undefined, page: 0 })}
              active={c.slug === category?.slug}
            >
              {c.name}
            </CategoryChip>
          ))}
        </nav>
        <SortSelect value={params.sort} />
      </div>

      {!result.ok ? (
        <CatalogUnavailable />
      ) : (result.data.content?.length ?? 0) === 0 ? (
        <EmptyState
          icon={<PackageSearch />}
          title="Nothing matches yet"
          description={params.q ? "Try a shorter word or browse a category." : "This category is empty for now."}
          action={
            <Button asChild variant="outline">
              <Link href="/products">See all products</Link>
            </Button>
          }
        />
      ) : (
        <>
          <p className="mb-6 text-sm text-muted">{pluralize(result.data.totalElements ?? 0, "product")}</p>
          <ProductGrid products={result.data.content ?? []} priorityCount={4} />
          <Pagination
            page={result.data.page ?? 0}
            totalPages={result.data.totalPages ?? 1}
            hrefFor={(page: number) => catalogHref({ ...params, page } satisfies CatalogParams)}
          />
        </>
      )}
    </>
  );
}

function CategoryChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-primary text-primary-foreground" : "bg-surface hover:border-foreground/30",
      )}
    >
      {children}
    </Link>
  );
}

function CatalogSkeleton() {
  return (
    <>
      <div className="border-b pb-8">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="mt-4 h-4 w-96 max-w-full" />
      </div>
      <div className="flex gap-2 py-4">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
      <ProductGridSkeleton />
    </>
  );
}
