import Link from "next/link";
import { CartButton } from "@/features/cart/components/cart-button";
import { SearchBox } from "@/features/catalog/components/search-box";
import { UserMenu } from "@/features/auth/components/user-menu";
import { site } from "@/shared/config/site";
import { Container } from "@/shared/ui/primitives";
import { ThemeToggle } from "@/shared/ui/theme-toggle";
import { MainNav } from "./main-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <Container className="flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2.5 font-display text-2xl tracking-tight" aria-label={`${site.name} home`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- a tiny static SVG needs no optimisation */}
          <img src="/icon.svg" alt="" width={32} height={32} className="size-8" />
          {site.name}
        </Link>
        <MainNav />
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <SearchBox className="hidden md:block" />
          <ThemeToggle />
          <CartButton />
          <UserMenu />
        </div>
      </Container>
    </header>
  );
}
