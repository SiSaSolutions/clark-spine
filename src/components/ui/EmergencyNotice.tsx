import { AlertTriangle } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Emergency / safety notice — icon + text so the warning is not conveyed by
 * color alone. Shared by the contact form and the online scheduling page.
 * `compact` is a slimmer treatment for use inside a form card, where the notice
 * must precede the fields without dominating them.
 */
export function EmergencyNotice({
  message,
  className,
  compact = false,
}: {
  message: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="note"
      className={cn(
        "border-warning/30 bg-warning/5 flex items-start rounded-md border",
        compact ? "gap-2.5 px-3 py-2.5" : "gap-3 p-4",
        className,
      )}
    >
      <AlertTriangle
        aria-hidden="true"
        className={cn(
          "text-warning shrink-0",
          compact ? "mt-0.5 size-4" : "mt-0.5 size-5",
        )}
      />
      <p className={cn("text-ink", compact ? "text-xs leading-relaxed" : "text-sm")}>
        {message}
      </p>
    </div>
  );
}
