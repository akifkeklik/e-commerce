import type { Product } from "@/shared/api/types";

export function primaryImage(product: Product) {
  const images = product.images?.filter((i) => i.url) ?? [];
  return images.find((i) => i.primary) ?? images[0];
}
