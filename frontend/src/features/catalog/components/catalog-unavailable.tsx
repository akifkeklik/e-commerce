import { CloudOff } from "lucide-react";
import { EmptyState } from "@/shared/ui/primitives";
import { RetryButton } from "@/shared/ui/retry-button";

/**
 * Shown when the API could not be reached in time — usually the free-tier instance waking up.
 * The failure is never cached, so a retry fetches again.
 */
export function CatalogUnavailable() {
  return (
    <EmptyState
      icon={<CloudOff />}
      title="The store is waking up"
      description="The demo API sleeps when nobody is shopping and takes up to a minute to start. Give it a moment and try again."
      action={<RetryButton />}
    />
  );
}
