import { cn } from "@/lib/utils";

export function MascotMark({ className }: { className?: string }) {
  return (
    <img
      alt=""
      width="32"
      height="32"
      src="/favicon.svg"
      className={cn("size-8 shrink-0", className)}
    />
  );
}

export function Wordmark({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <MascotMark className="size-10" />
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
