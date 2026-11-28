import { humanize } from "@/shared/lib/format";
import { Badge } from "@/shared/ui/primitives";
import { STATUS_TONE } from "../lib/status";

export function OrderStatusBadge({ status }: { status?: string }) {
  return <Badge tone={STATUS_TONE[status ?? ""] ?? "neutral"}>{humanize(status)}</Badge>;
}
