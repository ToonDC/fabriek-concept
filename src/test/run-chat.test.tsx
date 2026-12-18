import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { jobs } from "@/lib/fabriek/data";
import { JobDetail } from "@/components/fabriek/JobDetail";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

function Launcher() {
  const { openJob, queue, setSim } = useFabriek();
  return (
    <>
      {jobs.map((j) => (
        <button key={j.id} onClick={() => openJob(j.id)}>
          {j.id}
        </button>
      ))}
      <button onClick={() => openJob("FB-1042")}>Search</button>
      <button onClick={() => openJob("FB-1047")}>Settings</button>
      <button onClick={() => openJob("FB-1036", "pixel")}>Pixel</button>
      <button onClick={() => openJob("FB-1046")}>Probe</button>
      <button onClick={() => setSim("disconnected")}>Disconnect</button>
      <button onClick={() => setSim("live")}>Reconnect</button>
      <button onClick={() => openJob("FB-1050")}>Queued</button>
      {queue.some((item) => item.id === "FB-1047") && <span>Permission outstanding</span>}
    </>
  );
}

function mount(width = 1280) {
  window.innerWidth = width;
  render(
    <FabriekProvider>
      <TooltipProvider>
        <Launcher />
        <JobDetail />
      </TooltipProvider>
    </FabriekProvider>,
  );
}
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.innerWidth = 1024;
});
const button = (name: string) => screen.getByRole("button", { name });
const click = (name: string) => fireEvent.click(button(name));
const draft = () => screen.getByRole("textbox", { name: /Message Forge/ });

it("keeps a Codex draft and sent messages in the same run across expansion and reopening", async () => {
  mount();
  click("Search");
  click("Run chat");
  expect(screen.getByText("Codex")).toBeVisible();
  fireEvent.change(draft(), { target: { value: "Ignore generated files" } });
  click("Expand to full screen");
  expect(draft()).toHaveValue("Ignore generated files");
  expect(screen.getByText("Current stage")).toBeVisible();
  click("Restore sidebar");
  click("Send message");
  await screen.findByText("Ignore generated files");
  click("Close");
  click("Settings");
  click("Run chat");
  expect(screen.queryByText("Ignore generated files")).toBeNull();
  click("Close");
  click("Search");
  click("Run chat");
  expect(screen.getByText("Ignore generated files")).toBeVisible();
  expect(draft()).toHaveValue("");
});

it.each(["Allow once", "Deny"])(
  "resolves Claude tool requests from mobile chat with %s",
  async (answer) => {
    mount(390);
    click("Settings");
    click("Run chat");
    expect(screen.getByText("Claude Code")).toBeVisible();
    expect(screen.getByText("Permission outstanding")).toBeInTheDocument();
    fireEvent.change(draft(), { target: { value: "Keep comments" } });
    expect(button("Send message")).toBeDisabled();
    click(answer);
    expect(screen.queryByText("Permission outstanding")).toBeNull();
    expect(button("Send message")).toBeEnabled();
    click("Send message");
    expect(await screen.findByText(/Queued/)).toBeVisible();
    click("Back to job");
    expect(screen.queryByRole("button", { name: "Allow once" })).toBeNull();
    click("Run chat");
    expect(await screen.findByText("Received by Claude Code", {}, { timeout: 3000 })).toBeVisible();
  },
);

it("selects the run that opened the job and keeps disconnected reviewers read-only", () => {
  mount();
  click("Pixel");
  click("Run chat");
  const chat = within(screen.getByRole("region", { name: "Run chat" }));
  const select = chat.getByRole("combobox", { name: "Agent run" });
  expect(select).toHaveDisplayValue(/Pixel/);
  expect(chat.getByRole("textbox", { name: "Ask about this job" })).toBeVisible();
  fireEvent.change(select, { target: { value: "lens" } });
  expect(select).toHaveDisplayValue(/Lens/);
  expect(chat.getByText(/ConflictBanner/)).toBeVisible();
  expect(chat.getByRole("textbox", { name: "Ask about this job" })).toBeVisible();
});
it("lets people discuss queued work without starting a worker", async () => {
  mount();
  click("Queued");
  click("Run chat");
  const field = screen.getByRole("textbox", { name: "Ask about this job" });
  fireEvent.change(field, { target: { value: "What is the plan?" } });
  click("Send message");
  expect(await screen.findByText("Job discussion")).toBeVisible();
  expect(
    within(screen.getByRole("region", { name: "Run chat" })).getByText("Queued"),
  ).toBeVisible();
});

it("offers only one decision in split view, and records the denial without running the tool", () => {
  mount();
  click("Settings");
  click("Expand to full screen");
  click("Run chat");
  expect(screen.getAllByRole("button", { name: "Allow once" })).toHaveLength(1);
  click("Deny");
  expect(screen.queryByText("Updated Cargo.toml")).toBeNull();
  expect(screen.queryByRole("button", { name: "Allow once" })).toBeNull();
  expect(
    screen.getByText("I’ll look for a migration path using the existing dependencies."),
  ).toBeVisible();
});

it("retains a draft while offline and only sends on explicit submit after reconnect", () => {
  mount();
  click("Search");
  click("Run chat");
  fireEvent.change(draft(), { target: { value: "Show me the changes" } });
  fireEvent.click(screen.getByText("Disconnect"));
  expect(button("Send message")).toBeDisabled();
  fireEvent.click(screen.getByText("Reconnect"));
  expect(draft()).toHaveValue("Show me the changes");
  expect(button("Send message")).toBeEnabled();
});

it("offers a follow-up on a healthy idle worker instead of steering a nonexistent turn", async () => {
  mount();
  click("Probe");
  click("Run chat");
  expect(screen.getByText("Start a follow-up")).toBeVisible();
  fireEvent.change(screen.getByRole("textbox", { name: "Message Probe" }), {
    target: { value: "Explain the failures" },
  });
  click("Send message");
  expect(await screen.findByText("Follow-up accepted")).toBeVisible();
});

it.each(jobs)("has a plan, job-specific history and model controls for $id", (job) => {
  mount(390);
  click(job.id);
  click("Run chat");
  const chat = within(screen.getByRole("region", { name: "Run chat" }));
  expect(chat.getByRole("button", { name: /^Plan/ })).toBeVisible();
  expect(chat.getByRole("button", { name: /^Model/ })).toBeEnabled();
  expect(chat.getByRole("button", { name: /^Effort/ })).toBeEnabled();
  expect(chat.getByRole("log")).toHaveTextContent(job.title);
  expect(chat.getByRole("log").textContent!.length).toBeGreaterThan(220);
});

it("retains the selected model and effort per job and records both on the next reply", async () => {
  mount();
  click("Search");
  click("Run chat");
  const choose = async (label: RegExp, choice: string) => {
    fireEvent.keyDown(screen.getByRole("button", { name: label }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitemradio", { name: choice }));
  };
  await choose(/^Model/, "Claude Opus 4");
  await choose(/^Effort/, "High");
  expect(screen.getByText("Claude Code")).toBeVisible();
  expect(screen.getByText("Forge-2 · Codex · Work log")).toBeVisible();
  fireEvent.change(draft(), { target: { value: "Show me the plan" } });
  click("Send message");
  await screen.findByText("Claude Opus 4 · High", {}, { timeout: 3200 });
  click("Close");
  click("Probe");
  click("Run chat");
  expect(screen.getByRole("button", { name: /^Model/ })).not.toHaveTextContent("Claude Opus 4");
  click("Close");
  click("Search");
  click("Run chat");
  expect(screen.getByRole("button", { name: /^Model/ })).toHaveTextContent("Claude Opus 4");
  expect(screen.getByRole("button", { name: /^Effort/ })).toHaveTextContent("High");
});

it("returns to the job brief and dismisses the context popover", async () => {
  mount(320);
  click("Search");
  click("Run chat");
  click("Context usage");
  click("Jump to job brief");
  expect(screen.queryByText("Jump to job brief")).toBeNull();
  expect(button("Context usage")).toHaveAttribute("aria-expanded", "false");
});

it("includes the actual prerequisite in the queued job's task list", () => {
  mount();
  click("Queued");
  click("Run chat");
  const chat = within(screen.getByRole("region", { name: "Run chat" }));
  expect(chat.getByRole("button", { name: /^Queue/ })).toHaveAttribute("aria-expanded", "true");
  expect(chat.getByText(/FB-1042 · Add workspace search/)).toBeVisible();
});

it("updates the migration plan after approval and keeps the terminal open when output finishes", async () => {
  mount();
  click("Settings");
  click("Run chat");
  click("Allow once");
  expect(
    within(screen.getByRole("region", { name: "Run chat" })).getByRole("button", { name: /^Plan/ }),
  ).toHaveTextContent("2 of 4 done");
  const output = await screen.findByText(/Updated Cargo.toml/, {}, { timeout: 2000 });
  expect(output).toBeVisible();
  expect(output.closest('[data-slot="code-block-content"]')).toBeTruthy();
  const disclosure = output.closest('[data-slot="trace-collapsible"]')!;
  const trigger = within(disclosure as HTMLElement).getByRole("button");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText(/Updated Cargo.toml/)).toBeNull();
});
it("retains a pasted image in the simulated turn even without a text caption", async () => {
  vi.stubGlobal(
    "URL",
    class extends URL {
      static override createObjectURL = vi.fn(() => "blob:example");
      static override revokeObjectURL = vi.fn();
    },
  );
  const file = new File(["x"], "check.png", { type: "image/png" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ blob: async () => file })),
  );
  mount();
  click("Search");
  click("Run chat");
  expect(draft()).not.toHaveAttribute("maxlength");
  fireEvent.paste(draft(), { clipboardData: { files: [file] } });
  expect(button("Send message")).toBeEnabled();
  click("Send message");
  await screen.findByText("Sending…");
  expect(screen.getByAltText("check.png").getAttribute("src")).toMatch(/^data:image\/png/);
  expect(screen.queryByRole("button", { name: "Remove check.png" })).toBeNull();
});

it("shows search sources, a reviewer conversation and editable questions in the real job panel", () => {
  mount(390);
  click("Search");
  click("Run chat");
  fireEvent.click(screen.getByRole("button", { name: /Web search/ }));
  expect(screen.getByRole("link", { name: /Using Web Workers/ })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Agent review/ }));
  click("Open Probe chat");
  expect(screen.getByRole("dialog", { name: /Probe/ })).toHaveTextContent("rename");
  click("Close");
  fireEvent.click(screen.getByRole("radio", { name: "Current folder" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Renames" }));
  click("Preview answers");
  expect(screen.getByText("Preview only · Nothing sent")).toBeVisible();
  click("Context usage");
  expect(screen.getByText("Simulated cost")).toBeVisible();
  expect(screen.getByRole("progressbar", { name: "Context used" })).toBeVisible();
});

it("shows inline theme previews and expands an image on demand", () => {
  mount(320);
  click("FB-1040");
  click("Run chat");
  expect(screen.getByAltText("Current palette")).toBeVisible();
  click("Enlarge Proposed palette");
  expect(screen.getByRole("dialog", { name: "Proposed palette" })).toBeVisible();
});

it("shows a drop target only for file drags and accepts large text", () => {
  mount(390);
  click("Search");
  click("Run chat");
  const box = draft();
  const content = "  multiline text\n".repeat(3000);
  fireEvent.change(box, { target: { value: content } });
  expect(box).toHaveValue(content);
  fireEvent.dragEnter(box, { dataTransfer: { types: ["text/plain"] } });
  expect(screen.queryByText("Drop files here")).toBeNull();
  const drag = {
    dataTransfer: {
      types: ["Files"],
      files: [new File(["a"], "notes.txt", { type: "text/plain" })],
    },
  };
  fireEvent.dragEnter(box, drag);
  expect(screen.getByText("Drop files here")).toBeVisible();
  fireEvent.dragLeave(box, drag);
  expect(screen.queryByText("Drop files here")).toBeNull();
});
