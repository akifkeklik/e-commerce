"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/shared/lib/cn";

const links = [
  { href: "/products", label: "Shop all" },
  { href: "/products?category=audio", label: "Audio" },
  { href: "/products?category=wearables", label: "Wearables" },
  { href: "/products?category=home", label: "Home" },
];

/** The links prerender statically; the active one is marked once the URL is known. */
export function MainNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <ActiveNavLinks />
    </Suspense>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            "rounded-full px-3 py-1.5 text-sm text-muted transition-colors hover:text-foreground",
            link.href === "/products" && pathname === "/products" && "text-foreground",
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
