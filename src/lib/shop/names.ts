import type { AiConfig } from "@/lib/ai/types";

const NAMES = { gemini: "Google", openai: "OpenAI", anthropic: "Anthropic" } as const;

/** The company that gets the text. For an address of their own, that is the address. */
export function shortName({ provider, baseUrl }: Pick<AiConfig, "provider" | "baseUrl">): string {
  if (provider !== "custom") return NAMES[provider];
  try {
    return new URL(baseUrl ?? "").host;
  } catch {
    return "your own server";
  }
}
