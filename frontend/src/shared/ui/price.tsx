import { formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";

export function Price({
  amount,
  compareAt,
  currency = "USD",
  className,
}: {
  amount: number | undefined;
  compareAt?: number | null;
  currency?: string;
  className?: string;
}) {
  const onSale = compareAt != null && amount != null && compareAt > amount;
  return (
    <span className={cn("inline-flex items-baseline gap-2 tabular-nums", className)}>
      <span className={cn("font-semibold", onSale && "text-danger")}>{formatMoney(amount, currency)}</span>
      {onSale && (
        <s className="text-sm font-normal text-muted">
          <span className="sr-only">Was </span>
          {formatMoney(compareAt, currency)}
        </s>
      )}
    </span>
  );
}
