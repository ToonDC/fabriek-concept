import { DashboardFab } from "@/components/fabriek/DashboardFab";
import { Agents } from "@/components/fabriek/agents/Agents";
import { expect, it, afterEach, vi } from "vitest";
import { JobDetail } from "@/components/fabriek/JobDetail";
import { parentRoute, MobileNavigation } from "@/components/fabriek/mobile-navigation";
import { act, renderHook, render, screen, fireEvent, cleanup } from "@testing-library/react";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { attentionCount } from "@/lib/fabriek/action-center";
import { TooltipProvider } from "@/components/ui/tooltip";
import { JobsTable } from "@/components/fabriek/JobsTable";
import { PlanningReview } from "@/components/fabriek/planning/PlanningReview";
import { ReviewIDE } from "@/components/fabriek/ide/ReviewIDE";
import { FactoryChatProvider, FactoryChatSurface } from "@/components/fabriek/FactoryChat";
import { MobileAttention } from "@/components/fabriek/MobileAttention";

vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ subscribe: () => () => {} }),
  useRouterState: () => "/jobs",
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.innerWidth = 1024;
});
it("provides an in-app parent for embedded deep links", () => {
  expect(parentRoute("/projects/atlas")).toBe("/");
  expect(parentRoute("/agents?definition=forge")).toBe("/agents");
  expect(parentRoute("/settings?section=appearance")).toBe("/settings");
  expect(parentRoute("/jobs")).toBe("/");
});

it("counts unique actionable items and restores waiting items quietly", () => {
  const { result } = renderHook(useFabriek, { wrapper: FabriekProvider });
  const queue = result.current.queue;
  expect(attentionCount(queue)).toBe(10);
  expect(attentionCount(queue.slice(1))).toBe(9);
  expect(attentionCount([...queue, ...queue])).toBe(10);
  const waiting = queue.find((i) => i.lane === "Waiting on others")!;
  act(() => result.current.snooze(waiting.id, "hour"));
  expect(attentionCount(result.current.queue)).toBe(10);
  act(() => result.current.wake(waiting.id));
  expect(attentionCount(result.current.queue)).toBe(10);
  expect(attentionCount([])).toBe(0);
});

it("applies mobile filters only on Apply", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <JobsTable />
      </TooltipProvider>
    </FabriekProvider>,
  );
  const filters = () => fireEvent.click(screen.getByRole("button", { name: "Filters" }));
  filters();
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.getByText("Improve keyboard navigation")).toBeVisible();
  filters();
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  fireEvent.click(screen.getByRole("button", { name: "Apply" }));
  expect(screen.queryByText("Improve keyboard navigation")).toBeNull();
  expect(screen.getByText("Migrate settings to TOML")).toBeVisible();
});

it("opens a revision's inline preview as a full screen discussion", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <PlanningReview />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByText(/Can we define how long/));
  expect(screen.getByRole("dialog", { name: "Discussion" })).toHaveTextContent("Can we define");
  fireEvent.click(screen.getByRole("button", { name: "View lines" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("steps through one file at a time", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <ReviewIDE prId="gh-482" onSelect={() => {}} />
      </TooltipProvider>
    </FabriekProvider>,
  );
  const previous = () => screen.getByRole("button", { name: "Previous file" });
  expect(previous()).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Next file" }));
  expect(previous()).toBeEnabled();
});

it("confirms before clearing the current chat draft", () => {
  window.innerWidth = 390;
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  render(
    <FabriekProvider>
      <FactoryChatProvider>
        <FactoryChatSurface />
      </FactoryChatProvider>
    </FabriekProvider>,
  );
  expect(screen.getByRole("button", { name: /Pause Fab · welcome/ })).toBeVisible();
  fireEvent.click(screen.getByText("Summarize project progress"));
  expect(screen.getByRole("button", { name: /Pause Fab · waiting/ })).toBeVisible();
  fireEvent.click(screen.getByLabelText("New conversation"));
  fireEvent.click(screen.getByText("Keep conversation"));
  expect(screen.getByLabelText("Message the factory")).toHaveValue("Summarize project progress");
});

it("keeps Undo inside the attention dialog after a row disappears", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <MobileNavigation>
        <MobileAttention />
        <div data-testid="underlay">
          <DashboardFab />
        </div>
      </MobileNavigation>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByLabelText(/Needs your attention, 10/));
  fireEvent.click(screen.getByRole("button", { name: /Pause Fab · attention/ }));
  expect(screen.getByTestId("underlay").querySelector("img")).toHaveAttribute(
    "src",
    "/fab/blocked-still.webp",
  );
  fireEvent.click(screen.getByRole("button", { name: /Waiting \d/ }));
  expect(screen.getByRole("button", { name: /Resume Fab · waiting/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Actionable \d/ }));
  expect(screen.getAllByText("CI failed").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Blocked").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByLabelText(/Snooze Migrate settings/));
  fireEvent.click(screen.getByText("For one hour"));
  expect(screen.getByText(/9 actionable across/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(screen.getByText(/10 actionable across/)).toBeVisible();
});

it("retains a change request when a job moves between the sheet and mobile layout", () => {
  const listeners = new Set<() => void>();
  const media = window.matchMedia("(width < 900px)");
  vi.stubGlobal("matchMedia", () => ({
    ...media,
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  }));
  function resize(width: number) {
    act(() => {
      window.innerWidth = width;
      listeners.forEach((listener) => listener());
    });
  }
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <JobsTable />
        <JobDetail />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByLabelText(/^Open FB-1031/));
  fireEvent.click(screen.getByText("Request changes"));
  fireEvent.change(screen.getByLabelText("Change request note"), {
    target: { value: "Please add a test." },
  });
  for (const width of [900, 320]) {
    resize(width);
    expect(screen.getByLabelText("Change request note")).toHaveValue("Please add a test.");
  }
});

it("keeps an explicit IDE review even when the desktop project conflicts", () => {
  function Scope() {
    const { setProject } = useFabriek();
    return <button onClick={() => setProject("atlas")}>Scope Atlas</button>;
  }
  const view = (show: boolean) => (
    <FabriekProvider>
      <TooltipProvider>
        <Scope />
        {show && <ReviewIDE prId="gh-482" onSelect={() => {}} />}
      </TooltipProvider>
    </FabriekProvider>
  );
  const page = render(view(false));
  fireEvent.click(screen.getByText("Scope Atlas"));
  page.rerender(view(true));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Add retry budget");
});
it("clears a deleted project from applied job filters", () => {
  window.innerWidth = 390;
  function Delete() {
    const { deleteProject } = useFabriek();
    return <button onClick={() => deleteProject("ledger")}>Remove Ledger</button>;
  }
  render(
    <FabriekProvider>
      <TooltipProvider>
        <Delete />
        <JobsTable />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByText("Filters"));
  fireEvent.change(screen.getByLabelText("Project filter"), { target: { value: "ledger" } });
  fireEvent.click(screen.getByText("Apply"));
  fireEvent.click(screen.getByText("Remove Ledger"));
  expect(screen.getByText("Improve keyboard navigation")).toBeVisible();
});
it("recovers a file draft after switching files when storage is denied", () => {
  vi.stubGlobal("sessionStorage", {
    getItem() {
      throw new DOMException("denied", "SecurityError");
    },
  });
  const page = (file: "task.md" | "rules.md") => (
    <FabriekProvider>
      <TooltipProvider>
        <Agents selected="forge" file={file} navigate={vi.fn()} />
      </TooltipProvider>
    </FabriekProvider>
  );
  const view = render(page("task.md"));
  fireEvent.click(screen.getByText("Edit file"));
  fireEvent.change(screen.getByLabelText("Definition Markdown"), {
    target: { value: "Edited instructions" },
  });
  view.rerender(page("rules.md"));
  expect(screen.queryByText("Resume edit")).toBeNull();
  view.rerender(page("task.md"));
  fireEvent.click(screen.getByText("Resume edit"));
  expect(screen.getByLabelText("Definition Markdown")).toHaveValue("Edited instructions");
});
it("keeps a mobile agent edit in its dialog through preview and cancelled discard", () => {
  window.innerWidth = 390;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <Agents selected="forge" file="task.md" navigate={vi.fn()} />
      </TooltipProvider>
    </FabriekProvider>,
  );
  fireEvent.click(screen.getByText("Edit file"));
  expect(screen.getByRole("dialog")).toHaveTextContent("task.md");
  fireEvent.change(screen.getByLabelText("Definition Markdown"), {
    target: { value: "New instructions" },
  });
  fireEvent.click(screen.getByText("Preview diff"));
  fireEvent.click(screen.getByText("Close"));
  fireEvent.click(screen.getByText("Keep editing"));
  fireEvent.click(screen.getByText("Edit Markdown"));
  expect(screen.getByLabelText("Definition Markdown")).toHaveValue("New instructions");
  fireEvent.click(screen.getByText("Save v2"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("New instructions")).toBeVisible();
});

it("keeps the factory composer model and effort when expanding the floating chat", async () => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const page = (compact: boolean) => (
    <FabriekProvider>
      <FactoryChatProvider>
        <FactoryChatSurface compact={compact} />
      </FactoryChatProvider>
    </FabriekProvider>
  );
  const view = render(page(true));
  fireEvent.keyDown(screen.getByRole("button", { name: /^Model/ }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Claude Sonnet 4" }));
  fireEvent.keyDown(screen.getByRole("button", { name: /^Effort/ }), { key: "Enter" });
  fireEvent.click(await screen.findByRole("menuitemradio", { name: "Low" }));
  fireEvent.click(screen.getByText("Summarize project progress"));
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  await screen.findByText("Claude Sonnet 4 · Low");
  view.rerender(page(false));
  expect(screen.getByRole("button", { name: /^Model/ })).toHaveTextContent("Claude Sonnet 4");
  expect(screen.getByRole("button", { name: /^Effort/ })).toHaveTextContent("Low");
  expect(screen.getByText("Claude Sonnet 4 · Low")).toBeVisible();
});

it.each([390, 1280])(
  "ignores an attachment completed after a Factory chat reset at %ipx",
  async (width) => {
    window.innerWidth = width;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "URL",
      class extends URL {
        static override createObjectURL = () => "blob:old-chat";
        static override revokeObjectURL = vi.fn();
      },
    );
    const file = new File(["sample"], "old-chat.txt", { type: "text/plain" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ blob: async () => file })),
    );
    let finishRead!: () => void;
    const reading = new Promise<void>((started) => {
      vi.stubGlobal(
        "FileReader",
        class {
          result = "data:text/plain;base64,c2FtcGxl";
          onloadend!: () => void;
          readAsDataURL() {
            finishRead = () => this.onloadend();
            started();
          }
        },
      );
    });
    render(
      <FabriekProvider>
        <FactoryChatProvider>
          <FactoryChatSurface compact={width > 900} />
        </FactoryChatProvider>
      </FabriekProvider>,
    );
    const input = () => screen.getByLabelText("Message the factory");
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    fireEvent.change(input(), { target: { value: "Old conversation" } });
    fireEvent.paste(input(), { clipboardData: { files: [file] } });
    click("Send message");
    await reading;
    click("New conversation");
    if (width < 900) click("Start new chat");
    fireEvent.change(input(), { target: { value: "New draft" } });

    await act(async () => finishRead());

    expect(input()).toHaveValue("New draft");
    expect(screen.queryByText("Old conversation")).toBeNull();
    expect(screen.queryByText("old-chat.txt")).toBeNull();
    click("Send message");
    expect(await screen.findByText("New draft")).toBeVisible();
  },
);
