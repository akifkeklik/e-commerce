"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/shared/lib/cn";
import { SORTS, type ProductSort } from "../lib/sort";

export function SortSelect({ value }: { value: ProductSort }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function onChange(sort: string) {
    const next = new URLSearchParams(searchParams);
    if (sort === "newest") next.delete("sort");
    else next.set("sort", sort);
    next.delete("page");
    const query = next.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <label className={cn("flex items-center gap-2 text-sm", pending && "opacity-60")}>
      <span className="text-muted">Sort</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 cursor-pointer rounded-full border bg-surface px-3 text-sm focus-visible:border-ring focus-visible:outline-none"
      >
        {Object.entries(SORTS).map(([key, { label }]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
