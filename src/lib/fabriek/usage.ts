export type Usage = {
  model: string | null;
  used: number | null;
  limit: number | null;
  input: number | null;
  cached: number | null;
  output: number | null;
  reasoning: number | null;
};

// Standard short-context USD per million tokens, Dec 2026.
// developers.openai.com/api/docs/pricing, platform.claude.com/docs/en/about-claude/pricing,
// ai.google.dev/gemini-api/docs/pricing. Never substitute a different model's rate.
const prices = new Map<string, [number, number, number]>([
  ["gpt-5", [1.25, 0.125, 10]],
  ["gpt-5-mini", [0.25, 0.025, 2]],
  ["claude-sonnet-4", [3, 0.3, 15]],
  ["claude-opus-4", [15, 1.5, 75]],
  ["gemini-2.5-pro", [1.25, 0.125, 10]],
]);

export function apiEstimate({ model, input, cached, output }: Usage) {
  const rates = model && prices.get(model.toLowerCase().replaceAll(" ", "-"));
  if (!rates || input == null || cached == null || output == null || cached > input) return null;
  const [fresh, hit, out] = rates;
  return ((input - cached) * fresh + cached * hit + output * out) / 1e6;
}
export function contextStats({ used, limit }: Usage) {
  if (used == null || !limit) return null;
  return {
    percent: Math.min(100, Math.round((used / limit) * 100)),
    remaining: Math.max(0, limit - used),
  };
}

// This prototype approximates text at four characters per token and uses a
// fixed file allowance. Only repeated context is counted as a cache hit.
export function simulatedUsage(
  model: string,
  initial: { input: string; output: string; files: number },
  turns: { input: string; output: string; files: number }[],
  previous = { input: 0, output: 0, used: 0, cached: 0, reasoning: 0 },
): Usage {
  const tokens = (text: string) => Math.ceil(text.length / 4);
  const inputSize = (t: typeof initial) => tokens(t.input) + t.files * 1250;
  let { input, output, cached, used } = previous;
  const limit = 128000;
  for (const turn of [initial, ...turns]) {
    const reused = Math.min(used, limit);
    cached += reused;
    const fresh = inputSize(turn),
      reply = tokens(turn.output);
    input += reused + fresh;
    output += reply;
    used = Math.min(limit, reused + fresh + reply);
  }
  return { model, input, output, cached, used, limit, reasoning: previous.reasoning };
}
