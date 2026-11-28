import { ArrowRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogUnavailable } from "@/features/catalog/components/catalog-unavailable";
import { ProductGrid, ProductGridSkeleton } from "@/features/catalog/components/product-grid";
import { getCategories, getFeaturedProducts } from "@/features/catalog/server/queries";
import { site } from "@/shared/config/site";
import { Button } from "@/shared/ui/button";
import { Container, Skeleton } from "@/shared/ui/primitives";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=1600&q=80&auto=format&fit=crop";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Container className="mt-20">
        <SectionHeading title="Shop by category" href="/products" />
        <Suspense fallback={<CategoriesSkeleton />}>
          <Categories />
        </Suspense>
      </Container>
      <Container className="mt-20">
        <SectionHeading title="Featured" href="/products" />
        <Suspense fallback={<ProductGridSkeleton count={4} />}>
          <FeaturedProducts />
        </Suspense>
      </Container>
      <Container className="mt-20">
        <Promises />
      </Container>
    </>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <Container className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">New season</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight sm:text-7xl">
            Fewer, better things.
          </h1>
          <p className="mt-5 text-lg text-muted">
            Headphones, watches, bags and furniture chosen to last — with honest prices and no noise.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/products">
                Shop the collection <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/products?category=home">Explore home</Link>
            </Button>
          </div>
          <p className="mt-8 text-sm text-muted">
            Use <code className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-foreground">{site.discountCodes[0].code}</code>{" "}
            at checkout for {site.discountCodes[0].label.toLowerCase()}.
          </p>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-surface-muted lg:aspect-[5/6]">
          <Image
            src={HERO_IMAGE}
            alt="A bright living room with modern chairs and a floor lamp"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      </Container>
    </section>
  );
}

function SectionHeading({ title, href }: { title: string; href: string }) {
  return (
    <div className="mb-8 flex items-end justify-between">
      <h2 className="font-display text-3xl tracking-tight sm:text-4xl">{title}</h2>
      <Link href={href} className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        View all <ArrowRight className="size-4" />
      </Link>
    </div>
  );
}

async function Categories() {
  const result = await getCategories();
  if (!result.ok) return <CatalogUnavailable />;
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {result.data.map((category) => (
        <li key={category.id}>
          <Link
            href={`/products?category=${category.slug}`}
            className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-surface-muted"
          >
            {category.imageUrl && (
              <Image
                src={category.imageUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <p className="font-display text-2xl">{category.name}</p>
              <p className="mt-1 text-sm text-white/80">{category.productCount} products</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function CategoriesSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="aspect-[4/5] rounded-2xl" />
      ))}
    </div>
  );
}

async function FeaturedProducts() {
  const result = await getFeaturedProducts();
  if (!result.ok) return <CatalogUnavailable />;
  return <ProductGrid products={result.data.slice(0, 8)} />;
}

function Promises() {
  const items = [
    { icon: Truck, title: "Free shipping", text: "On every order, no minimum." },
    { icon: RotateCcw, title: "Cancel any time", text: "Paid orders are refunded in full." },
    { icon: ShieldCheck, title: "Simulated payments", text: "A demo store: no card is ever charged." },
  ];
  return (
    <ul className="grid gap-6 rounded-3xl border bg-surface p-8 sm:grid-cols-3">
      {items.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon className="size-5" />
          </div>
          <div>
            <p className="font-medium">{title}</p>
            <p className="text-sm text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
