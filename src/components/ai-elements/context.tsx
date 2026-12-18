import { useState } from "react";
import { BookMarked, X } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { apiEstimate, contextStats, type Usage } from "@/lib/fabriek/usage";

const count = (n: number | null) => n?.toLocaleString("en-US") ?? "—";
const dollars = (n: number) => (n > 0 && n < 0.01 ? "<$0.01" : "$" + n.toFixed(2));

// A tap / keyboard variant of the AI Elements Context pattern.
export function Context({ usage, onJump }: { usage: Usage; onJump?: () => void }) {
  const [open, setOpen] = useState(false);
  const windowStats = contextStats(usage);
  const percent = windowStats?.percent;
  const cost = apiEstimate(usage);
  const costText = cost == null ? "Cost —" : (cost >= 0.01 ? "≈" : "") + dollars(cost);
  const label = percent == null ? "—" : percent + "%";
  const color =
    percent == null
      ? "text-muted-foreground"
      : percent >= 90
        ? "text-destructive"
        : percent >= 75
          ? "text-amber-600"
          : "text-primary";
  const totals = [
    ["Input", usage.input],
    ["Cached input", usage.cached],
    ["Output", usage.output],
    ["Reasoning", usage.reasoning],
  ] as const;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        aria-label="Context usage"
        aria-description={label + " used · " + costText}
        title={label + " used · " + costText + " · Session details"}
        className="composer-usage flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-xs tabular-nums text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-[18px] -rotate-90"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
        >
          <circle cx="12" cy="12" r="9" className="opacity-20" />
          <circle
            cx="12"
            cy="12"
            r="9"
            pathLength="100"
            strokeDasharray={(percent ?? 0) + " 100"}
            className={color}
          />
        </svg>
        <span className="usage-percent">{label}</span>
        <span className="usage-price">{costText}</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={10}
        collisionPadding={10}
        aria-label="Session usage"
        className="w-[min(20rem,calc(100vw-20px))] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-2xl border-0 p-4 text-sm shadow-lg tabular-nums"
      >
        <div className="flex items-center justify-between gap-2">
          <strong>Context window</strong>
          <span className={"ml-auto font-semibold " + color}>
            {percent == null ? "—" : percent + "%"}
          </span>
          <button
            type="button"
            aria-label="Close usage"
            className="-mr-2 grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
            onClick={() => setOpen(false)}
          >
            <X className="size-4" />
          </button>
        </div>
        {windowStats ? (
          <>
            <div
              className="my-2 h-1.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Context used"
              aria-valuenow={percent}
              aria-valuemax={100}
              aria-valuemin={0}
            >
              <div
                className={"h-full rounded-full bg-current " + color}
                style={{ width: percent + "%" }}
              />
            </div>
            <p className="text-[13px]">
              {count(usage.used)} of {count(usage.limit)} tokens used
            </p>
            <p className="text-xs text-muted-foreground">
              {count(windowStats.remaining)} remaining · Simulated
            </p>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Context size unavailable for this session.
          </p>
        )}
        <div className="mt-5 flex items-center justify-between">
          <strong>Simulated cost</strong>
          <strong>{cost == null ? "—" : dollars(cost)}</strong>
        </div>
        <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
          {usage.model ?? "Unknown model"} · USD
        </p>
        <dl className="mt-3 space-y-1">
          {totals.map(([name, value], i) => (
            <div
              key={name}
              className={
                "flex items-center justify-between " +
                (i % 2 ? "pl-3 text-xs text-muted-foreground" : "text-[13px]")
              }
            >
              <dt>{name}</dt>
              <dd>{count(value)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          {cost == null
            ? "No estimate available for this model or token breakdown."
            : "Sample session priced at the selected model’s API rates. No charges apply."}
        </p>
        {onJump && (
          <button
            type="button"
            className="mt-3 flex items-center gap-2 py-1 text-xs font-medium text-primary"
            onClick={() => {
              setOpen(false);
              onJump();
            }}
          >
            <BookMarked className="size-4" />
            Jump to job brief
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
