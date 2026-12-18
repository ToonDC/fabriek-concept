import { describe, it, expect } from "vitest";
import { apiEstimate, contextStats, simulatedUsage } from "@/lib/fabriek/usage";
const usage = {
  model: "gpt-5",
  used: 81000,
  limit: 100000,
  input: 2000000,
  cached: 1000000,
  output: 1000000,
  reasoning: 300000,
};
describe("Context usage", () => {
  it("uses the last window and charges cached tokens once, with reasoning included in output", () => {
    expect(contextStats(usage)).toEqual({ percent: 81, remaining: 19000 });
    expect(apiEstimate(usage)).toBeCloseTo(11.375);
    expect(apiEstimate({ ...usage, model: "Claude Sonnet 4" })).toBeCloseTo(18.3);
  });
  it("keeps over-limit context bounded and unknown values distinct from zero", () => {
    expect(contextStats({ ...usage, used: 110000 })).toEqual({
      percent: 100,
      remaining: 0,
    });
    expect(contextStats({ ...usage, limit: null })).toBeNull();
    expect(apiEstimate({ ...usage, input: 0, output: 0, cached: 0, reasoning: 0 })).toBe(0);
    for (const delta of [{ model: "unknown" }, { output: null }, { cached: 3000000 }]) {
      expect(apiEstimate({ ...usage, ...delta })).toBeNull();
    }
  });
});

it("keeps the active window separate from prior turns and counts attachments once", () => {
  const turn = { input: "data", output: "done", files: 0 };
  const result = simulatedUsage("GPT-5", { ...turn, files: 1 }, [turn, turn]);
  expect(result).toMatchObject({ used: 1256, cached: 2506, input: 3759, output: 3 });
});
