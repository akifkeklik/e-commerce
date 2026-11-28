"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { cn } from "@/shared/lib/cn";

/**
 * The header search. It renders the same markup on the server and in the browser and picks up
 * ?q= after mounting, so it needs no Suspense boundary and never causes a hydration mismatch on
 * pages served from the cache.
 */
export function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    // Show the search a shared /products?q= link was opened with (the URL is an external system).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(new URLSearchParams(window.location.search).get("q") ?? "");
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <form role="search" onSubmit={onSubmit} className={cn("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products"
        aria-label="Search products"
        autoFocus={autoFocus}
        className="h-10 w-full rounded-full border bg-surface pr-4 pl-10 text-sm transition-colors placeholder:text-muted/70 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 focus-visible:outline-none md:w-64"
      />
    </form>
  );
}
