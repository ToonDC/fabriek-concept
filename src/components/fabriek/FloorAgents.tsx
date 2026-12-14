import { Bot, Cpu, GitFork, Plus, RotateCcw, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lineColumns } from "@/lib/fabriek/data";
import {
  modelChoices,
  type Assignment,
  type FloorAgents,
  type FloorStep,
} from "@/lib/fabriek/floor-agents";
import { useFabriek } from "@/lib/fabriek/store";
import { cn } from "@/lib/utils";
import { Emblem } from "./agents/Emblem";

const field =
  "h-9 w-full min-w-0 truncate rounded-md border bg-card px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function AssignmentRow({
  label,
  item,
  allowModelOverride,
  onChange,
  remove,
}: {
  label: string;
  item: Assignment;
  allowModelOverride: boolean;
  onChange: (value: Assignment) => void;
  remove?: (() => void) | undefined;
}) {
  const { agentDefinitions, preferredModel } = useFabriek();
  return (
    <div className="flex items-center gap-2">
      <span className="hidden @[300px]:block">
        <Emblem id={item.agent} small />
      </span>
      <div
        className={cn(
          "grid min-w-0 flex-1 items-center gap-1.5",
          allowModelOverride
            ? "@[400px]:grid-cols-[1.15fr_1fr]"
            : "@[400px]:grid-cols-[minmax(0,1fr)_8.5rem]",
        )}
      >
        <select
          className={field}
          aria-label={label + " agent"}
          value={item.agent}
          onChange={(e) => onChange({ agent: e.target.value })}
        >
          {agentDefinitions.map((agent) => (
            <option key={agent.id} value={agent.id}>
              {agent.name} · {agent.role}
            </option>
          ))}
        </select>
        {allowModelOverride ? (
          <select
            className={field}
            aria-label={label + " model"}
            value={item.model ?? ""}
            onChange={(e) =>
              onChange(e.target.value ? { ...item, model: e.target.value } : { agent: item.agent })
            }
          >
            <option value="">Auto · {preferredModel(item.agent)}</option>
            {modelChoices.map((model) => (
              <option key={model}>{model}</option>
            ))}
          </select>
        ) : (
          <output
            aria-label={label + " model"}
            className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground"
          >
            <Cpu className="size-3.5 text-structure" aria-hidden="true" />
            {preferredModel(item.agent)}
          </output>
        )}
      </div>
      {remove && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="shrink-0 text-muted-foreground hover:text-danger"
          aria-label={"Remove " + label}
          onClick={remove}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

export function FloorEditor({
  overrides,
  onChange,
}: {
  overrides?: Partial<FloorAgents>;
  onChange?: (next: Partial<FloorAgents>) => void;
}) {
  const { defaultFloor, setDefaultFloor, sim, agentDefinitions } = useFabriek();
  const floor = { ...defaultFloor, ...overrides };
  function update(key: FloorStep, items: Assignment[]) {
    if (onChange) onChange({ ...overrides, [key]: items });
    else setDefaultFloor({ ...defaultFloor, [key]: items });
  }

  return (
    <fieldset
      disabled={sim !== "live"}
      className="@container min-w-0 divide-y rounded-lg border disabled:opacity-70"
    >
      <legend className="sr-only">Factory floor agents</legend>
      {lineColumns.map(({ key, label }, index) => {
        const custom = overrides && key !== "decision" && !!overrides[key];
        const reviews = key === "reviews";
        const items = key === "decision" ? [] : floor[key];
        return (
          <div key={key} className={cn("flex gap-2.5 px-3 py-3", reviews && "bg-muted/40")}>
            <span className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-sm font-semibold">{label}</h3>
                {reviews && (
                  <span className="inline-flex items-center gap-1 rounded bg-accent px-1.5 py-0.5 text-[11px] font-medium text-primary">
                    <GitFork className="size-3" />
                    {items.length} {items.length > 1 ? "in parallel" : "reviewer"}
                  </span>
                )}
                {overrides &&
                  key !== "decision" &&
                  (custom ? (
                    <button
                      type="button"
                      className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      aria-label={"Reset " + label + " to default"}
                      onClick={() => {
                        const next = { ...overrides };
                        delete next[key];
                        onChange?.(next);
                      }}
                    >
                      <RotateCcw className="size-3" /> Use default
                    </button>
                  ) : (
                    <span className="ml-auto text-[11px] text-muted-foreground">Default</span>
                  ))}
              </div>
              {key === "decision" ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <UserRound className="size-4" />A person approves integration.
                </p>
              ) : (
                items.map((item, i) => (
                  <AssignmentRow
                    key={i}
                    label={reviews ? "Reviewer " + (i + 1) : label}
                    item={item}
                    allowModelOverride={!!overrides}
                    onChange={(next) =>
                      update(
                        key,
                        items.map((a, n) => (n === i ? next : a)),
                      )
                    }
                    remove={
                      reviews && items.length > 1
                        ? () =>
                            update(
                              key,
                              items.filter((_, n) => n !== i),
                            )
                        : undefined
                    }
                  />
                ))
              )}
              {reviews && (
                <label className="relative inline-flex cursor-pointer items-center gap-1 rounded px-1 py-1 text-xs font-semibold text-primary hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
                  <Plus className="size-3.5" /> Add reviewer
                  <select
                    aria-label="Add reviewer"
                    className="absolute inset-0 w-full cursor-pointer opacity-0"
                    value=""
                    onChange={(e) => update("reviews", [...items, { agent: e.target.value }])}
                  >
                    <option disabled value="">
                      Choose an agent
                    </option>
                    {agentDefinitions.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} · {agent.role}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
}

export function DefaultFloorSettings() {
  const { sim } = useFabriek();
  return (
    <section className="panel space-y-3 p-4" aria-labelledby="default-floor-title">
      <div>
        <h2 id="default-floor-title" className="flex items-center gap-2 text-base font-semibold">
          <Bot className="size-5 text-structure" /> Default factory line
        </h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Projects inherit these assignments. Set preferred models in Agents or override them in a
          project’s Floor agents tab.
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {sim === "live"
            ? "Changes apply immediately for this session. Existing runs stay as they are."
            : "Switch to the live preview to edit assignments."}
        </p>
      </div>
      <FloorEditor />
    </section>
  );
}
