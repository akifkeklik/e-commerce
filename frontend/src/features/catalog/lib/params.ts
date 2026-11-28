import { isProductSort, type ProductSort } from "./sort";

export type CatalogParams = {
  category?: string;
  q?: string;
  sort: ProductSort;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the shop's URL state, ignoring anything malformed rather than failing. */
export function parseCatalogParams(raw: RawParams): CatalogParams {
  const sort = first(raw.sort);
  const page = Number.parseInt(first(raw.page) ?? "", 10);
  const q = first(raw.q)?.trim().slice(0, 100);
  return {
    category: first(raw.category) || undefined,
    q: q || undefined,
    sort: isProductSort(sort) ? sort : "newest",
    page: Number.isFinite(page) && page > 0 ? page - 1 : 0,
  };
}

/** The URL for a shop state; pages are 1-based in the URL and defaults are left out. */
export function catalogHref(params: CatalogParams): string {
  const search = new URLSearchParams();
  if (params.category) search.set("category", params.category);
  if (params.q) search.set("q", params.q);
  if (params.sort !== "newest") search.set("sort", params.sort);
  if (params.page > 0) search.set("page", String(params.page + 1));
  const query = search.toString();
  return query ? `/products?${query}` : "/products";
}
