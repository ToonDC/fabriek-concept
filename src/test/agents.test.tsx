import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Agents } from "@/components/fabriek/agents/Agents";
import { agents } from "@/lib/fabriek/data";
import {
  definitionId,
  definitions,
  definitionFiles,
  initialDefinitions,
  definitionReducer,
  initialLibrary,
  libraryReducer,
  newDefinition,
  fileSuggestion,
} from "@/lib/fabriek/agent-definitions";
import { FabriekProvider } from "@/lib/fabriek/store";
import { TooltipProvider } from "@/components/ui/tooltip";

describe("Agent definitions", () => {
  it("maps observed runs to reusable definitions with separate file histories", () => {
    for (const run of agents) {
      const files = initialDefinitions[definitionId(run.id)]!;
      expect(Object.keys(files)).toEqual([...definitionFiles]);
      for (const file of definitionFiles) expect(files[file][0]!.text).toMatch(/^# /);
    }
    expect(definitionId("forge-2")).toBe(definitionId("forge-4"));
    const updated = definitionReducer(initialDefinitions, {
      type: "revision",
      id: "forge",
      file: "task.md",
      version: 1,
      text: "Updated task",
      summary: "Change the handoff",
      resolve: "forge-handoff",
    });
    expect(updated["forge"]!["task.md"]).toHaveLength(2);
    expect(updated["forge"]!["task.md"][0]!.threads[0]!.resolved).toBe(true);
    expect(updated["forge"]!["rules.md"]).toBe(initialDefinitions["forge"]!["rules.md"]);
    expect(updated["scribe"]).toBe(initialDefinitions["scribe"]);
    expect(initialDefinitions["forge"]!["task.md"][0]!.threads[0]!.resolved).toBe(false);
  });
  it("shows working runs first and opens the definition from either Forge run", () => {
    const navigate = vi.fn();
    render(
      <FabriekProvider>
        <TooltipProvider>
          <Agents selected={undefined} file="task.md" navigate={navigate} />
        </TooltipProvider>
      </FabriekProvider>,
    );
    expect(screen.getAllByRole("button", { name: /Open definition for/ })).toHaveLength(
      agents.filter((a) => a.status === "working").length,
    );
    fireEvent.change(screen.getByLabelText("Filter runs"), { target: { value: "all" } });
    for (const name of ["Forge-2", "Forge-4"]) {
      fireEvent.click(screen.getByLabelText("Open definition for " + name));
      expect(navigate).toHaveBeenLastCalledWith("forge");
    }
  });
  it("shows each agent’s goal and skills independently of the open file", () => {
    const page = (selected: string) => (
      <FabriekProvider>
        <TooltipProvider>
          <Agents selected={selected} file="memory.md" navigate={vi.fn()} />
        </TooltipProvider>
      </FabriekProvider>
    );
    const view = render(page("forge"));
    for (const agent of definitions) {
      view.rerender(page(agent.id));
      const overview = screen.getByLabelText("Agent overview");
      expect(overview).toHaveTextContent(agent.goal);
      expect(agent.skills.length).toBeGreaterThan(0);
      for (const skill of agent.skills) expect(overview).toHaveTextContent(skill);
    }
  });
  it("applies an AI preview only after review and save", () => {
    render(
      <FabriekProvider>
        <TooltipProvider>
          <Agents selected="forge" file="task.md" navigate={vi.fn()} />
        </TooltipProvider>
      </FabriekProvider>,
    );
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    const thread = initialDefinitions["forge"]!["task.md"][0]!.threads[0]!;
    expect(
      screen.getByLabelText("Open discussion on line " + thread.start).parentElement,
    ).toHaveTextContent(definitions[0]!.outcome);
    click("Open discussion on line " + thread.start);
    click("Ask AI");
    click("Use feedback");
    click("Preview as edit");
    expect(screen.getByLabelText("Revision changes")).toHaveTextContent("If a check cannot run");
    click("Save v2");
    expect(screen.getByLabelText("View revision")).toHaveValue("2");
    expect(screen.getByLabelText("Document lines")).toHaveTextContent("If a check cannot run");
    fireEvent.change(screen.getByLabelText("View revision"), { target: { value: "1" } });
    expect(screen.getByLabelText("Document lines")).not.toHaveTextContent("If a check cannot run");
  });
  it("only needs a unique name and creates independent files without a run", () => {
    const navigate = vi.fn();
    const page = (selected?: string) => (
      <FabriekProvider>
        <TooltipProvider>
          <Agents selected={selected} file="task.md" navigate={navigate} />
        </TooltipProvider>
      </FabriekProvider>
    );
    const view = render(page());
    const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
    click("New agent");
    const name = screen.getByLabelText("Name");
    for (const invalid of ["   ", "  FoRge "]) {
      fireEvent.change(name, { target: { value: invalid } });
      expect(screen.getByRole("button", { name: "Create agent" })).toBeDisabled();
    }
    fireEvent.change(name, { target: { value: "  Scout  " } });
    fireEvent.keyDown(document, { key: "Escape" });
    click("Keep editing");
    expect(name).toHaveValue("  Scout  ");
    click("Create agent");
    const id = navigate.mock.calls[0]![0];
    expect(id).not.toContain("Scout");
    expect(navigate).toHaveBeenCalledWith(id, "task.md");
    view.rerender(page(id));
    expect(screen.getByLabelText("Document lines")).toHaveTextContent("Scout · General");
    expect(screen.getByText("No runs in this view.")).toBeVisible();
    for (const file of definitionFiles)
      expect(screen.getByRole("button", { name: file })).toBeVisible();
    click("New agent");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "scout" } });
    expect(screen.getByRole("alert")).toHaveTextContent("already exists");
  });
  it("keeps a custom task, revisions and chat separate from the seed library", () => {
    const definition = newDefinition({
      name: " Pip ",
      category: "QA",
      task: "Review keyboard access.\nCheck tab order.",
      skills: " Focus management, , ARIA, Focus management ",
    });
    expect(definition.goal).toBe("Review keyboard access.");
    expect(definition.skills).toEqual(["Focus management", "ARIA"]);
    const { id } = definition;
    const created = libraryReducer(initialLibrary, { type: "create", definition });
    const files = created.files[id]!;
    expect(files["task.md"][0]!.text).toContain("# Pip · QA\n\nReview keyboard access.");
    for (const name of definitionFiles) {
      expect(files[name]).toHaveLength(1);
      expect(files[name][0]!.text).toMatch(/^# /);
      expect(files[name][0]!.threads).toEqual([]);
    }
    const answer = fileSuggestion("memory.md", "Add an example");
    const chat = libraryReducer(created, {
      type: "chat",
      key: id,
      question: "Add an example",
      answer,
    });
    expect(chat.chats[id]?.[0]?.answer).toContain("Note template");
    expect(chat.files).toBe(created.files);
    const saved = libraryReducer(chat, {
      type: "revision",
      id,
      file: "memory.md",
      text: files["memory.md"][0]!.text + "\n\n" + answer,
      summary: "Add example",
      version: 1,
    });
    expect(saved.files[id]!["memory.md"]).toHaveLength(2);
    expect(saved.files[id]!["task.md"]).toBe(files["task.md"]);
    expect(initialLibrary.files[id]).toBeUndefined();
    expect(libraryReducer(saved, { type: "create", definition })).toBe(saved);
  });
});
