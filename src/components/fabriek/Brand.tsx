import { cn } from "@/lib/utils";

/** Small, crisp SVG version of the Fabriek robot for the wordmark and tiny sizes. */
export function MascotMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden="true">
      {/* base */}
      <rect x="7" y="25" width="18" height="4" rx="2" className="fill-sidebar-accent" />
      <rect x="9" y="26.4" width="14" height="1.2" rx="0.6" className="fill-sidebar-primary" opacity="0.8" />
      {/* arm */}
      <path d="M16 25 L16 19" strokeWidth="3.2" strokeLinecap="round" className="stroke-success" />
      <circle cx="16" cy="19" r="2.2" className="fill-sidebar-accent" />
      {/* head */}
      <rect x="6" y="5" width="20" height="13" rx="5" className="fill-primary" />
      <rect x="8.5" y="7.5" width="15" height="8" rx="3.2" className="fill-sidebar" />
      <circle cx="12.6" cy="11.5" r="1.7" className="fill-sidebar-primary" />
      <circle cx="19.4" cy="11.5" r="1.7" className="fill-sidebar-primary" />
      <rect x="4.2" y="9.5" width="2" height="4" rx="1" className="fill-sidebar-accent" />
      <rect x="25.8" y="9.5" width="2" height="4" rx="1" className="fill-sidebar-accent" />
    </svg>
  );
}

export function Wordmark({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-sidebar-accent ring-1 ring-sidebar-border">
        <MascotMark className="size-7" />
      </span>
      {!collapsed && (
        <div className="leading-none">
          <div className="font-display text-[17px] font-bold tracking-[0.02em] text-sidebar-accent-foreground">
            Fabriek
          </div>
          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-sidebar-foreground/60">
            software factory
          </div>
        </div>
      )}
    </div>
  );
}
