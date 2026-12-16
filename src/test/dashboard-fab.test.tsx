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
