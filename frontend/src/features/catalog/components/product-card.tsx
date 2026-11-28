import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/shared/api/types";
import { Price } from "@/shared/ui/price";
import { Badge } from "@/shared/ui/primitives";
import { Rating } from "@/shared/ui/rating";
import { primaryImage } from "../lib/images";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const image = primaryImage(product);
  const discount = product.discountPercentage ?? 0;
  return (
    <Link href={`/products/${product.slug}`} className="group block focus-visible:outline-none">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-muted ring-ring/40 group-focus-visible:ring-4">
        {image ? (
          <Image
            src={image.url!}
            alt={image.altText ?? product.name ?? ""}
            fill
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid h-full place-items-center font-display text-3xl text-muted">{product.name?.[0]}</div>
        )}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {!product.inStock && <Badge tone="inverted">Sold out</Badge>}
          {product.inStock && discount > 0 && <Badge tone="danger">−{discount}%</Badge>}
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted">{product.category?.name}</p>
          <h3 className="truncate font-medium">{product.name}</h3>
          {(product.reviewCount ?? 0) > 0 && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <Rating value={product.averageRating ?? 0} />
              <span>({product.reviewCount})</span>
            </div>
          )}
        </div>
        <Price amount={product.price} compareAt={product.compareAtPrice} className="shrink-0 text-sm" />
      </div>
    </Link>
  );
}
