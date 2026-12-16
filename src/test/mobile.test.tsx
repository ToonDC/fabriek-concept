import { expect, it } from "vitest";
import { parentRoute } from "@/components/fabriek/mobile-navigation";
it("provides an in-app parent for embedded deep links", () => {
  expect(parentRoute("/projects/atlas")).toBe("/");
  expect(parentRoute("/agents?definition=forge")).toBe("/agents");
  expect(parentRoute("/settings?section=appearance")).toBe("/settings");
  expect(parentRoute("/jobs")).toBe("/");
});
