import { Check } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { humanize } from "@/shared/lib/format";
import { FULFILMENT_STEPS, fulfilmentIndex } from "../lib/status";

/** Where the order is on its way to the door; cancelled or refunded orders show no tracker. */
export function OrderProgress({ status }: { status?: string }) {
  const current = fulfilmentIndex(status);
  if (current < 0) return null;
  return (
    <ol className="mt-8 grid grid-cols-5 gap-2" aria-label="Order progress">
      {FULFILMENT_STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="flex flex-col gap-2" aria-current={i === current ? "step" : undefined}>
            <div className={cn("h-1.5 rounded-full", done ? "bg-accent" : "bg-surface-muted")} />
            <span className={cn("flex items-center gap-1 text-xs", done ? "text-foreground" : "text-muted")}>
              {i < current && <Check className="size-3 text-accent" />}
              <span className="truncate">{humanize(step)}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
