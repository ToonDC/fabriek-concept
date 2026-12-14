import type { Project } from "./data";

export type ProjectInput = { name: string; repo: string; jiraTicket: string };

export function projectFields(input: ProjectInput): Pick<Project, "name" | "repo" | "jiraTicket"> {
  const name = input.name.trim();
  if (!name) throw new Error("Project name is required");
  return { name, repo: input.repo.trim(), jiraTicket: input.jiraTicket.trim() };
}