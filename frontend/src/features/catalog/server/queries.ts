import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { backendFetch } from "@/shared/api/server/backend";
import type { Category, Product, ProductPage } from "@/shared/api/types";
import { SORTS, type ProductSort } from "../lib/sort";
import { CATALOG_TAG } from "./tags";

/**
 * Cached catalogue reads for Server Components. Successful results are cached for minutes and
 * revalidated in the background (and on demand when the BFF sees a catalogue write), so pages
 * render from cache even while the free-tier API is asleep.
 *
 * A failed read returns { ok: false } with a seconds-long lifetime, which keeps the failure out
 * of the prerendered shell; the next request tries again.
 */
export type Result<T> = { ok: true; data: T } | { ok: false; notFound: boolean };

/** Shorter than the 50 s prerender cache-fill limit, so a cold API cannot fail the build. */
const READ_TIMEOUT_MS = 25_000;

async function read<T>(path: string): Promise<Result<T>> {
  try {
    const res = await backendFetch(path, { signal: AbortSignal.timeout(READ_TIMEOUT_MS) });
    if (res.ok) return { ok: true, data: (await res.json()) as T };
    return { ok: false, notFound: res.status === 404 };
  } catch {
    return { ok: false, notFound: false };
  }
}

export const PAGE_SIZE = 12;

export async function getCategories(): Promise<Result<Category[]>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  const result = await read<Category[]>("/categories");
  if (result.ok) cacheLife("hours");
  else cacheLife("seconds");
  return result;
}

export async function getFeaturedProducts(): Promise<Result<Product[]>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  const result = await read<Product[]>("/products/featured");
  if (result.ok) cacheLife("minutes");
  else cacheLife("seconds");
  return result;
}

export async function getProducts(params: {
  page: number;
  sort: ProductSort;
  categoryId?: string;
  query?: string;
}): Promise<Result<ProductPage>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  const query = new URLSearchParams({
    page: String(Math.max(0, params.page)),
    size: String(PAGE_SIZE),
    sortBy: SORTS[params.sort].sortBy,
    sortDir: SORTS[params.sort].sortDir,
  });
  let path: string;
  if (params.query) {
    query.set("q", params.query);
    path = `/products/search?${query}`;
  } else if (params.categoryId) {
    path = `/products/category/${encodeURIComponent(params.categoryId)}?${query}`;
  } else {
    path = `/products?${query}`;
  }
  const result = await read<ProductPage>(path);
  if (result.ok) cacheLife("minutes");
  else cacheLife("seconds");
  return result;
}

export async function getProductBySlug(slug: string): Promise<Result<Product>> {
  "use cache";
  cacheTag(CATALOG_TAG);
  const result = await read<Product>(`/products/slug/${encodeURIComponent(slug)}`);
  if (result.ok || result.notFound) cacheLife("minutes");
  else cacheLife("seconds");
  return result;
}
