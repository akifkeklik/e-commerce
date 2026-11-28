import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, PackageCheck, RotateCcw, Truck } from "lucide-react";
import { AddToCart } from "@/features/cart/components/add-to-cart";
import { CatalogUnavailable } from "@/features/catalog/components/catalog-unavailable";
import { primaryImage } from "@/features/catalog/lib/images";
import { getProductBySlug } from "@/features/catalog/server/queries";
import { ProductReviews } from "@/features/reviews/components/product-reviews";
import { Price } from "@/shared/ui/price";
import { Badge, Container, Separator, Skeleton } from "@/shared/ui/primitives";
import { Rating } from "@/shared/ui/rating";

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProductBySlug(slug);
  if (!result.ok) return { title: "Product" };
  const product = result.data;
  const image = primaryImage(product);
  return {
    title: product.name,
    description: product.shortDescription,
    openGraph: image?.url ? { images: [{ url: image.url }] } : undefined,
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Container className="py-8">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductDetails params={params} />
      </Suspense>
    </Container>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const result = await getProductBySlug(slug);
  if (!result.ok) {
    if (result.notFound) notFound();
    return <CatalogUnavailable />;
  }
  const product = result.data;
  const image = primaryImage(product);
  const stock = product.stockQuantity ?? 0;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-muted">
        <Link href="/products" className="hover:text-foreground">
          Shop
        </Link>
        {product.category && (
          <>
            <ChevronRight className="size-3.5" />
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-foreground">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="relative aspect-square overflow-hidden rounded-[2rem] bg-surface-muted lg:sticky lg:top-24 lg:self-start">
          {image?.url && (
            <Image
              src={image.url}
              alt={image.altText ?? product.name ?? ""}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          )}
          {(product.discountPercentage ?? 0) > 0 && (
            <Badge tone="danger" className="absolute top-4 left-4">
              Save {product.discountPercentage}%
            </Badge>
          )}
        </div>

        <div className="lg:py-4">
          <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">{product.name}</h1>
          {(product.reviewCount ?? 0) > 0 && (
            <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-foreground">
              <Rating value={product.averageRating ?? 0} size="md" />
              {(product.averageRating ?? 0).toFixed(1)} · {product.reviewCount} reviews
            </a>
          )}
          <Price amount={product.price} compareAt={product.compareAtPrice} className="mt-6 block text-2xl" />
          {product.shortDescription && <p className="mt-6 text-lg text-muted">{product.shortDescription}</p>}

          <div className="mt-8">
            <AddToCart productId={product.id!} productSlug={product.slug!} inStock={!!product.inStock} maxQuantity={stock} />
            <p className="mt-3 text-sm">
              {!product.inStock ? (
                <span className="text-danger">Sold out — check back soon.</span>
              ) : stock <= 5 ? (
                <span className="text-warning">Only {stock} left in stock.</span>
              ) : (
                <span className="text-success">In stock, ready to ship.</span>
              )}
            </p>
          </div>

          <ul className="mt-8 grid gap-3 rounded-2xl border bg-surface p-5 text-sm">
            <li className="flex items-center gap-3">
              <Truck className="size-4 text-muted" /> Free standard shipping
            </li>
            <li className="flex items-center gap-3">
              <RotateCcw className="size-4 text-muted" /> Cancel before it ships for a full refund
            </li>
            <li className="flex items-center gap-3">
              <PackageCheck className="size-4 text-muted" /> Stock is reserved the moment you order
            </li>
          </ul>

          {product.description && (
            <section className="mt-10">
              <h2 className="text-sm font-semibold">Details</h2>
              <p className="mt-3 leading-relaxed text-muted">{product.description}</p>
            </section>
          )}

          <Separator className="my-8" />
          <dl className="grid grid-cols-2 gap-y-3 text-sm">
            <dt className="text-muted">SKU</dt>
            <dd className="font-mono">{product.sku}</dd>
            {product.seller?.username && (
              <>
                <dt className="text-muted">Sold by</dt>
                <dd>{product.seller.username}</dd>
              </>
            )}
            {(product.tags?.length ?? 0) > 0 && (
              <>
                <dt className="text-muted">Tags</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {product.tags!.map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </dd>
              </>
            )}
          </dl>
        </div>
      </div>

      <ProductReviews
        productId={product.id!}
        averageRating={product.averageRating ?? 0}
        reviewCount={product.reviewCount ?? 0}
      />
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-10 pt-11 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
      <Skeleton className="aspect-square rounded-[2rem]" />
      <div className="space-y-4 lg:py-4">
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </div>
  );
}
