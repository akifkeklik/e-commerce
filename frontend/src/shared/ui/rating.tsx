import { Star } from "lucide-react";
import { cn } from "@/shared/lib/cn";

/** Read-only star rating; the value is announced as text. */
export function Rating({ value, className, size = "sm" }: { value: number; className?: string; size?: "sm" | "md" }) {
  const rounded = Math.round(value * 2) / 2;
  const icon = size === "sm" ? "size-3.5" : "size-4.5";
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = rounded >= i ? 1 : rounded >= i - 0.5 ? 0.5 : 0;
        return (
          <span key={i} className={cn("relative", icon)}>
            <Star className={cn("absolute inset-0 text-border", icon)} fill="currentColor" strokeWidth={0} />
            {fill > 0 && (
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={cn("text-star", icon)} fill="currentColor" strokeWidth={0} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
