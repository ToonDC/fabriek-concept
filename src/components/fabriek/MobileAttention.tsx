import { FabHeader } from "./DashboardFab";
import { Bell, ChevronRight, CircleAlert } from "lucide-react";
import { useState, useRef } from "react";
import { Sheet, SheetContent, SheetTitle, SheetHeader, SheetTrigger } from "@/components/ui/sheet";
import { attentionCount, type ActionItem } from "@/lib/fabriek/action-center";
import { useFabriek } from "@/lib/fabriek/store";
import { useMobileNavigation } from "./mobile-navigation";
import { SnoozeControl, SampleUpdate } from "./SnoozeControl";

export function MobileAttention() {
  const { queue, snoozedItems, projectName, openAction, dismiss, wake, sim, prs } = useFabriek();
  const { attention, setAttention } = useMobileNavigation();
  const [section, setSection] = useState("Actionable");
  const [source, setSource] = useState("All sources");
  const [lastSnoozed, setLastSnoozed] = useState<string>();
  const undo = snoozedItems.find((item) => item.id === lastSnoozed);
  const scroll = useRef(0);
  const failedChecks = new Set(prs.filter((pr) => pr.ci === "Failed").map((pr) => pr.id));
  const total = sim === "loading" ? "…" : attentionCount(queue);
  const filtered = (items: ActionItem[]) =>
    items.filter((i) => source === "All sources" || i.source === source);
  const lanes = [
    { label: "Actionable", items: queue.filter((i) => i.lane !== "Waiting on others") },
    { label: "Waiting", items: queue.filter((i) => i.lane === "Waiting on others") },
    { label: "Snoozed", items: snoozedItems },
  ];
  const current = lanes.find((l) => l.label === section)!;
  const groups = new Map<string, ActionItem[]>();
  for (const item of filtered(current.items)) {
    const group = groups.get(item.project) ?? [];
    group.push(item);
    groups.set(item.project, group);
  }
  return (
    <Sheet
      open={attention}
      onOpenChange={(open) => {
        if (open) {
          setLastSnoozed(undefined);
          setSection("Actionable");
          setSource("All sources");
          scroll.current = 0;
        }
        setAttention(open);
      }}
    >
      <SheetTrigger
        aria-label={`Needs your attention, ${total} actionable`}
        className="ml-auto flex min-h-11 items-center gap-1.5"
      >
        <Bell size={20} />
        <span
          className={
            total === 0
              ? "text-muted-foreground"
              : "bg-primary text-primary-foreground rounded-full px-2 py-0.5 text-xs font-bold"
          }
        >
          {total}
        </span>
      </SheetTrigger>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader>
          <SheetTitle>Needs your attention</SheetTitle>
        </SheetHeader>
        <FabHeader
          className="mx-3 mt-3 shrink-0"
          pose={
            !groups.size
              ? "idle"
              : section === "Snoozed"
                ? "sleeping"
                : section === "Waiting"
                  ? "waiting"
                  : "attention"
          }
        >
          <div className="grid gap-1 text-xs text-muted-foreground">
            <span>{total} actionable across all projects</span>
            <select
              aria-label="Source"
              className="mobile-select"
              value={source}
              onChange={(e) => {
                scroll.current = 0;
                setSource(e.target.value);
              }}
            >
              {["All sources", "Fabriek", "herdr", "GitHub"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </FabHeader>
        <div className="segments mx-3 mb-2">
          {lanes.map((l) => (
            <button
              key={l.label}
              aria-pressed={section === l.label}
              onClick={() => {
                scroll.current = 0;
                setSection(l.label);
              }}
            >
              {l.label} {filtered(l.items).length}
            </button>
          ))}
        </div>
        <div
          className="overflow-y-auto px-4 pb-8"
          key={section + source}
          ref={(el) => {
            if (el) el.scrollTop = scroll.current;
          }}
          onScroll={(e) => (scroll.current = e.currentTarget.scrollTop)}
        >
          {!groups.size && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              {sim === "loading"
                ? "Connecting…"
                : current.items.length
                  ? "No items from this source."
                  : "No items in this section."}
            </p>
          )}
          {Array.from(groups, ([project, items]) => (
            <section key={project}>
              <h3 className="font-semibold my-3 flex justify-between">
                {projectName(project)}
                <span className="font-mono text-muted-foreground text-sm">{items.length}</span>
              </h3>
              <div className="mobile-list">
                {items.map((i) => (
                  <article key={i.id} className="px-3 pt-3">
                    <button className="w-full text-left text-sm" onClick={() => openAction(i)}>
                      <span className="flex flex-wrap items-center gap-1 text-xs text-primary font-medium">
                        {(i.blocked || failedChecks.has(i.id)) && (
                          <strong className="inline-flex items-center gap-1 rounded bg-warning-soft px-1.5 py-0.5 text-warning">
                            <CircleAlert size={14} />
                            {i.blocked ? "Blocked" : "CI failed"}
                          </strong>
                        )}
                        {i.source}
                        {i.kind === "job" ? " · " + i.id : ""}
                        {i.lane === "Ready to merge" && " · Ready to merge"}
                      </span>
                      <span className="flex justify-between gap-2 font-semibold my-1">
                        {i.title}
                        <ChevronRight size={17} className="shrink-0 text-muted-foreground" />
                      </span>
                      <span className="text-muted-foreground text-[13px]">{i.reason}</span>
                    </button>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground min-h-11 [&>button]:min-h-11">
                      <SnoozeControl id={i.id} title={i.title} onSnoozed={setLastSnoozed} />
                      {section === "Snoozed" && <SampleUpdate id={i.id} />}
                      {i.kind !== "job" && (
                        <button className="ml-auto" onClick={() => dismiss(i.id)}>
                          Dismiss
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
        {undo && section !== "Snoozed" && (
          <div role="status" className="mobile-actions items-center text-sm">
            <span className="truncate flex-1">Snoozed · {undo.title}</span>
            <button className="font-semibold text-primary" onClick={() => wake(undo.id)}>
              Undo
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
