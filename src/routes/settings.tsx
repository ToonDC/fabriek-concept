import { DefaultFloorSettings } from "@/components/fabriek/FloorAgents";
import { createFileRoute } from "@tanstack/react-router";
import { FlaskConical, Info, Monitor, Moon, Sun } from "lucide-react";
import { useFabriek, type SimState, type ThemePref } from "@/lib/fabriek/store";
import { PageHeader } from "@/components/fabriek/StateViews";
import { simOptions } from "@/components/fabriek/AppShell";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Fabriek" },
      { name: "description", content: "Factory line, theme and prototype previews." },
      { property: "og:title", content: "Settings · Fabriek" },
      { property: "og:description", content: "Factory line, theme and prototype previews." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const themeCards: { value: ThemePref; label: string; icon: typeof Sun; body: string }[] = [
  { value: "light", label: "Light", icon: Sun, body: "Pale aqua workshop, charcoal text." },
  { value: "dark", label: "Dark", icon: Moon, body: "Charcoal floor, aqua highlights." },
  { value: "system", label: "System", icon: Monitor, body: "Follows your operating system." },
];

const simBodies: Record<SimState, string> = {
  live: "Normal operation. Sample work animates on the factory floor.",
  loading: "Skeleton placeholders while the local service is reached.",
  empty: "Connected, but no work in the factory. Every panel shows its empty state.",
  disconnected: "fabriekd unreachable. A banner appears and all actions are paused.",
  stale: "Data is 14 minutes old. Animations stop so nothing looks live.",
};

function Page() {
  const { theme, setTheme, sim, setSim } = useFabriek();

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Factory line, appearance and prototype previews." />

      <div className="space-y-5">
        <section className="panel p-4" aria-labelledby="theme-title">
          <h2 id="theme-title" className="text-base font-semibold">
            Appearance
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Stored on this device only.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
            {themeCards.map((t) => (
              <button
                key={t.value}
                role="radio"
                aria-checked={theme === t.value}
                onClick={() => setTheme(t.value)}
                className={cn(
                  "rounded-md border p-3 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  theme === t.value && "border-primary bg-highlight ring-1 ring-primary",
                )}
              >
                <t.icon className="size-4 text-structure" aria-hidden="true" />
                <div className="mt-2 text-sm font-semibold">{t.label}</div>
                <div className="text-xs text-muted-foreground">{t.body}</div>
              </button>
            ))}
          </div>
        </section>

        <DefaultFloorSettings />

        <section className="panel p-4" aria-labelledby="sim-title">
          <div className="flex items-center gap-2">
            <FlaskConical className="size-4 text-structure" aria-hidden="true" />
            <h2 id="sim-title" className="text-base font-semibold">
              Preview states
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Prototype only — simulate how the app behaves when the local service misbehaves.
          </p>
          <div className="mt-3 space-y-2" role="radiogroup" aria-label="Preview state">
            {simOptions.map((o) => (
              <button
                key={o.value}
                role="radio"
                aria-checked={sim === o.value}
                onClick={() => setSim(o.value)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  sim === o.value && "border-primary bg-highlight ring-1 ring-primary",
                )}
              >
                <span
                  className={cn(
                    "mt-1.5 size-2.5 shrink-0 rounded-full border",
                    sim === o.value ? "border-primary bg-primary" : "border-muted-foreground/50",
                  )}
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold">{o.label}</span>
                  <span className="block text-xs text-muted-foreground">{simBodies[o.value]}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel p-4" aria-labelledby="about-title">
          <div className="flex items-center gap-2">
            <Info className="size-4 text-structure" aria-hidden="true" />
            <h2 id="about-title" className="text-base font-semibold">
              About this prototype
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Fabriek is a design prototype for a local software factory: coding agents move jobs
            through specification, planning, implementation, testing, reviews and validation, and
            nothing integrates without a human decision. All data on these pages is fictional and
            hardcoded — no real repository is touched.
          </p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            fabriekd v0.4.2 · prototype build
          </p>
        </section>
      </div>
    </div>
  );
}
