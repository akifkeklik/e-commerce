/** Shop sort options and the API fields they map to (the API accepts only these fields). */
export const SORTS = {
  newest: { label: "Newest", sortBy: "createdAt", sortDir: "desc" },
  popular: { label: "Best selling", sortBy: "totalSales", sortDir: "desc" },
  rating: { label: "Top rated", sortBy: "averageRating", sortDir: "desc" },
  "price-asc": { label: "Price: low to high", sortBy: "price", sortDir: "asc" },
  "price-desc": { label: "Price: high to low", sortBy: "price", sortDir: "desc" },
} as const;

export type ProductSort = keyof typeof SORTS;

export function isProductSort(value: unknown): value is ProductSort {
  return typeof value === "string" && Object.hasOwn(SORTS, value);
}
