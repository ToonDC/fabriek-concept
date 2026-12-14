import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FabriekProvider, useFabriek } from "@/lib/fabriek/store";
import { projectFields } from "@/lib/fabriek/project-management";

describe("Project management", () => {
  it("requires a nonblank name", () => {
    expect(() => projectFields({ name: "  ", repo: "~/work", jiraTicket: "ABC-1" })).toThrow("Project name is required");
  });
  it("allows a project with only a name", () => {
    expect(projectFields({ name: " New project ", repo: "", jiraTicket: "" })).toEqual({ name: "New project", repo: "", jiraTicket: "" });
  });
  it("creates, edits and deletes a project in session state", () => {
    const { result } = renderHook(() => useFabriek(), { wrapper: FabriekProvider });
    act(() => result.current.saveProject({ name: "Example", repo: "", jiraTicket: "" }));
    const created = result.current.projects.find((p) => p.name === "Example");
    expect(created).toBeDefined();
    if (!created) throw new Error("Project missing");
    act(() => result.current.saveProject({ name: "Renamed", repo: "~/work/example", jiraTicket: "ABC-123" }, created.id));
    expect(result.current.projects.find((p) => p.id === created.id)).toMatchObject({ name: "Renamed", repo: "~/work/example", jiraTicket: "ABC-123" });
    act(() => result.current.deleteProject(created.id));
    expect(result.current.projects.some((p) => p.id === created.id)).toBe(false);
  });
});