import { generateText } from "@/lib/ai/client";
import type { AiConfig } from "@/lib/ai/types";
import type { Run } from "./result";

/** Sends one prompt and measures it. The answer is only ever shown as text. */
export async function run(config: AiConfig, prompt: string, limit: number, options: { signal: AbortSignal; onText: (soFar: string) => void }): Promise<Run> {
  const start = performance.now();
  let first: number | null = null;
  const { text, model, usage } = await generateText(config, {
    messages: [{ role: "user", content: prompt }],
    maxTokens: limit,
    signal: options.signal,
    onText: (soFar) => {
      first ??= performance.now() - start;
      options.onText(soFar);
    },
  });
  return { text, model, time: performance.now() - start, first, input: usage.inputTokens, output: usage.outputTokens };
}
