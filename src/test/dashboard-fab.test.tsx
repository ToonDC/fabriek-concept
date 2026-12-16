import { Agents } from "@/components/fabriek/agents/Agents";
import { JobsTable } from "@/components/fabriek/JobsTable";
import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";
import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";
import { MascotMark } from "@/components/fabriek/Brand";
import { FactoryFloor } from "@/components/fabriek/FactoryFloor";
import { ProjectPortfolio } from "@/components/fabriek/ProjectPortfolio";
import { TooltipProvider } from "@/components/ui/tooltip";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, act } from "@testing-library/react";
import { existsSync, statSync } from "node:fs";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { fabStatus } from "@/lib/fabriek/fab-status";
import { jobs, projects } from "@/lib/fabriek/data";
import { DashboardFab } from "@/components/fabriek/DashboardFab";
import states from "../../docs/fab-motion/states.json";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.innerWidth = 1024;
});

const live = { jobs, lines: {}, sim: "live" as const, isSnoozed: () => false };
it("prioritizes the portfolio's blocked jobs and scopes the floor to its own line", () => {
  expect(fabStatus(live)).toBe("blocked");
  expect(fabStatus(live, "atlas")).toBe("attention");
  expect(fabStatus(live, "harbor")).toBe("error");
  expect(fabStatus({ ...live, isSnoozed: () => true }, "atlas")).toBe("working");
  expect(fabStatus(live, "new")).toBe("idle");
  const queued = jobs.find((j) => j.lifecycle === "queued")!;
  expect(fabStatus({ ...live, jobs: [queued] })).toBe("waiting");
  expect(fabStatus({ ...live, jobs: jobs.filter((j) => j.lifecycle === "completed") })).toBe(
    "idle",
  );
});
it("overrides live data with the current connection state", () => {
  expect(fabStatus({ ...live, sim: "disconnected" })).toBe("disconnected");
  expect(fabStatus({ ...live, sim: "stale" })).toBe("warning");
  expect(fabStatus({ ...live, sim: "loading" })).toBe("thinking");
  expect(fabStatus({ ...live, sim: "empty" })).toBe("welcome");
});
it("ships compact animations and posters for all 13 poses", () => {
  expect(states).toHaveLength(13);
  for (const { id } of states) {
    const path = "public/fab/" + id;
    expect(existsSync(path + ".webp"), id).toBe(true);
    expect(statSync(path + ".webp").size).toBeLessThan(1100000);
    expect(statSync(path + "-still.webp").size).toBeLessThan(22000);
  }
});
function Controls() {
  const { lines, saveLineSettings, setSim, approve, setProject } = useFabriek();
  return (
    <>
      <button onClick={() => setProject("harbor")}>Global filter</button>
      <button
        onClick={() => saveLineSettings("atlas", { ...lines["atlas"]!.settings, paused: true })}
      >
        Hold
      </button>
      <button onClick={() => setSim("stale")}>Stale data</button>
      <button onClick={() => approve("FB-1031")}>Approve</button>
    </>
  );
}
const click = (s: string) => fireEvent.click(screen.getByText(s));
const imageSrc = () => document.querySelector(".dashboard-fab img")?.getAttribute("src");
function mountFab() {
  render(
    <FabriekProvider>
      <DashboardFab projectId="atlas" />
      <Controls />
    </FabriekProvider>,
  );
}
it("uses the current line through pause, resume, filters and stale data", () => {
  mountFab();
  expect(imageSrc()).toBe("/fab/attention.webp");
  fireEvent.click(screen.getByRole("button", { name: /Pause Fab/ }));
  click("Global filter");
  expect(imageSrc()).toBe("/fab/attention-still.webp");
  fireEvent.click(screen.getByRole("button", { name: /Resume Fab/ }));
  click("Hold");
  expect(imageSrc()).toBe("/fab/sleeping.webp");
  click("Stale data");
  expect(imageSrc()).toBe("/fab/warning-still.webp");
});
it("keeps reduced-motion users on still frames", () => {
  const media = window.matchMedia("");
  vi.spyOn(window, "matchMedia").mockImplementation((q) => ({
    ...media,
    matches: q.includes("reduced-motion"),
  }));
  mountFab();
  expect(imageSrc()).toBe("/fab/attention-still.webp");
  expect(screen.queryByRole("button", { name: /Pause Fab/ })).toBeNull();
});
it("acknowledges approval briefly before returning to active work", () => {
  vi.useFakeTimers();
  mountFab();
  click("Approve");
  expect(imageSrc()).toBe("/fab/happy.webp");
  act(() => vi.advanceTimersByTime(2100));
  expect(imageSrc()).toBe("/fab/working.webp");
});

it("immediately replaces a positive reaction when a line is paused", () => {
  mountFab();
  click("Approve");
  expect(imageSrc()).toBe("/fab/happy.webp");
  click("Hold");
  expect(imageSrc()).toBe("/fab/sleeping.webp");
});

it.each([390, 1280])("shows a single Fab on each dashboard at %i px", (width) => {
  window.innerWidth = width;
  const page = (child: React.ReactNode) => (
    <FabriekProvider>
      <TooltipProvider>{child}</TooltipProvider>
    </FabriekProvider>
  );
  const view = render(page(<ProjectPortfolio />));
  expect(screen.getByRole("button", { name: "New project" })).toBeVisible();
  expect(screen.getByRole("button", { name: /Pause Fab · blocked/ })).toBeVisible();
  expect(document.querySelectorAll(".dashboard-fab")).toHaveLength(1);
  view.rerender(
    page(<FactoryFloor project={projects.find((p) => p.id === "atlas")!} editAgents={() => {}} />),
  );
  expect(screen.getByRole("button", { name: "Floor agents" })).toBeVisible();
  expect(screen.getByRole("button", { name: /Pause Fab · attention/ })).toBeVisible();
  expect(document.querySelectorAll(".dashboard-fab")).toHaveLength(1);
});

it("uses the same Fab face in the navigation and browser tab", () => {
  const view = render(<MascotMark />);
  expect(view.container.querySelector("img")).toHaveAttribute("src", "/favicon.svg");
});
it.each([390, 1280])("follows the displayed jobs and agent runs at %i px", (width) => {
  window.innerWidth = width;
  const page = (child: React.ReactNode) => (
    <FabriekProvider>
      <TooltipProvider>{child}</TooltipProvider>
      <Controls />
    </FabriekProvider>
  );
  const view = render(page(<JobsTable />));
  expect(imageSrc()).toBe("/fab/blocked.webp");
  if (width === 390) {
    fireEvent.change(screen.getByLabelText("Search jobs"), { target: { value: "FB-1042" } });
    expect(imageSrc()).toBe("/fab/working.webp");
    fireEvent.change(screen.getByLabelText("Search jobs"), { target: { value: "no results" } });
    expect(imageSrc()).toBe("/fab/idle.webp");
  }
  view.rerender(page(<Agents selected={undefined} file="task.md" navigate={vi.fn()} />));
  expect(imageSrc()).toBe("/fab/working.webp");
  fireEvent.change(screen.getByLabelText("Filter runs"), { target: { value: "unknown" } });
  expect(imageSrc()).toBe("/fab/warning.webp");
  view.rerender(page(<Agents selected="forge" file="task.md" navigate={vi.fn()} />));
  expect(imageSrc()).toBe("/fab/waiting.webp");
  expect(document.querySelectorAll(".dashboard-fab")).toHaveLength(1);
  click("Stale data");
  expect(imageSrc()).toBe("/fab/warning-still.webp");
});
it("reacts to the reviewed PR and open planning discussions without duplicating Fab in embedded editors", () => {
  const page = (child: React.ReactNode) => (
    <FabriekProvider>
      <TooltipProvider>{child}</TooltipProvider>
    </FabriekProvider>
  );
  const view = render(page(<ReviewIDE prId="gh-482" onSelect={vi.fn()} />));
  expect(imageSrc()).toBe("/fab/error.webp");
  view.rerender(page(<ReviewIDE prId="gh-117" onSelect={vi.fn()} />));
  expect(imageSrc()).toBe("/fab/attention.webp");
  view.rerender(page(<PlanningReview />));
  expect(imageSrc()).toBe("/fab/attention.webp");
  view.rerender(page(<PlanningReview embeddedFile="spec.md" />));
  expect(imageSrc()).toBeUndefined();
});

it("keeps station, card and timing instructions available through the desktop floor help", () => {
  render(
    <FabriekProvider>
      <TooltipProvider>
        <FactoryFloor project={projects.find((p) => p.id === "atlas")!} editAgents={vi.fn()} />
      </TooltipProvider>
    </FabriekProvider>,
  );
  expect(screen.queryByText(/select a station to filter/i)).toBeNull();
  const help = screen.getByRole("button", { name: "How to use the factory floor" });
  fireEvent.click(help);
  const guide = screen.getByRole("dialog", { name: "How to use the factory floor" });
  expect(guide).toHaveTextContent(/select a station to filter/i);
  expect(guide).toHaveTextContent(/work card/i);
  expect(guide).toHaveTextContent(/clock/i);
  fireEvent.keyDown(guide, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

function mountStations(width: number) {
  window.innerWidth = width;
  function Floor() {
    const { project, setProject } = useFabriek();
    return (
      <>
        {["atlas", "beacon", "harbor"].map((id) => (
          <button key={id} onClick={() => setProject(id)}>
            Show {id}
          </button>
        ))}
        <FactoryFloor
          project={projects.find((item) => item.id === project) ?? projects[0]!}
          editAgents={vi.fn()}
        />
      </>
    );
  }
  render(
    <FabriekProvider>
      <TooltipProvider>
        <Floor />
        <Controls />
      </TooltipProvider>
    </FabriekProvider>,
  );
  click("Show atlas");
}
const scenes = () =>
  Array.from(document.querySelectorAll<HTMLImageElement>('img[src^="/fab/stations/"]'), (img) =>
    img.src.split("/").pop(),
  );

it.each([390, 1280])(
  "shows the current work at each station at %i px and pauses it with Fab",
  (width) => {
    mountStations(width);
    expect(scenes()).toEqual([
      "spec-idle.webp",
      "plan-idle.webp",
      "impl.webp",
      "test-idle.webp",
      "review-code-idle.webp",
      "validate-idle.webp",
      "decision.webp",
      "integrate.webp",
    ]);
    fireEvent.click(screen.getByRole("button", { name: /Pause Fab/ }));
    expect(scenes()).toContain("impl-still.webp");
    expect(scenes()).toContain("decision-still.webp");
    fireEvent.click(screen.getByRole("button", { name: /Resume Fab/ }));
    expect(scenes()).toContain("impl.webp");
    click("Hold");
    expect(scenes()).toContain("impl-still.webp");
    click("Show harbor");
    expect(scenes()).toContain("test-blocked.webp");
    expect(scenes()).toContain("integrate-idle.webp");
  },
);

it("focuses the review tool and its status on the selected review", () => {
  mountStations(1280);
  click("Show beacon");
  expect(scenes()).toContain("review-code-blocked.webp");
  fireEvent.click(screen.getByRole("button", { name: "Filter by UI/UX review" }));
  expect(scenes()).toContain("review-ux-idle.webp");
  fireEvent.click(screen.getByRole("button", { name: "Filter by Security review" }));
  expect(scenes()).toContain("review-security-blocked.webp");
  click("Stale data");
  expect(scenes()).toContain("plan-still.webp");
});
