import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { smallPages, tabs } from "../src/config/tools";

const PATHS = [...tabs.map((tab) => tab.href), ...smallPages, "/nothing-here"];
// Next keeps the pages a visitor has left in the document, hidden. The tests only look at what can be seen.
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true }).filter({ visible: true });
const weightOn = (page: Page) => page.locator(".scale-weight").filter({ visible: true });
async function openTab(page: Page, name: string) {
  const tab = page.getByRole("navigation", { name: "Tools" }).getByRole("link", { name });
  await tab.click();
  // The page before it stays in the document, so wait until the new one is really open.
  await expect(tab).toHaveAttribute("aria-current", "page");
}

/** Plays Google: the first answer fails, the next ones work. Nothing leaves this computer. */
async function mockGemini(page: Page) {
  const asked: { url: string; key: string | undefined }[] = [];
  let answers = 0;
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    const url = route.request().url();
    asked.push({ url, key: route.request().headers()["x-goog-api-key"] });
    if (url.includes(":countTokens")) return route.fulfill({ json: { totalTokens: 1234 } });
    if (!url.includes(":streamGenerateContent")) return route.fulfill({ json: { models: [{ name: "models/gemini-3.5-flash-lite", displayName: "Gemini 3.5 Flash-Lite", supportedGenerationMethods: ["generateContent"] }] } });
    if (!answers++) return route.fulfill({ status: 400, json: { error: { code: 400, message: "Something is wrong", status: "INVALID_ARGUMENT" } } });
    const isRewrite = (route.request().postData() ?? "").includes("responseJsonSchema");
    const text = isRewrite ? JSON.stringify({ prompt: "Explain quantum computing in 3 sentences.", changes: [{ what: "Added a length.", why: "The model knows when to stop." }] }) : "<img src=x onerror=alert(1)> Hello Ravi";
    const chunk = { candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 1000 } };
    return route.fulfill({ contentType: "text/event-stream", body: `data: ${JSON.stringify(chunk)}\n\n` });
  });
  return asked;
}

test("weigh a prompt, fix it, compare it and keep it", async ({ page }) => {
  await page.goto("/");
  const weight = weightOn(page);
  await expect(weight).toContainText("26 tokens");
  await field(page, "Your prompt").fill("Explain quantum computing");
  // The tokenizer is loaded now. Until then the scale shows a guess.
  await expect(weight).toContainText(/^\s*3 tokens/, { timeout: 60_000 });
  await expect(page.locator(".label")).toContainText("Exact");
  // Another maker cuts text in another way, so this has to be an estimate.
  await field(page, "Price for").selectOption("claude-opus-5-6");
  await expect(weight).toContainText("about 5 tokens");
  await expect(page.locator(".label")).toContainText("Estimate");
  // Signs that need several tokens, and a megabyte of text.
  await field(page, "Your prompt").fill("👩‍🚀 తెలుగు हिन्दी");
  await expect(weight).not.toContainText("about 5 tokens");
  await field(page, "Price for").selectOption("gpt-5.4-mini");
  await field(page, "Your prompt").fill("tea ".repeat(262_144));
  await expect(weight).toContainText("262,145 tokens", { timeout: 20_000 });
  await field(page, "Your prompt").fill("Explain quantum computing");
  await expect(weight).toContainText(/^\s*3 tokens/);

  await openTab(page, "Improve");
  await expect(page.getByRole("heading", { name: "Say more with less." })).toBeVisible();
  await page.getByRole("button", { name: "Set a length" }).click();
  const prompt = field(page, "Your prompt");
  await expect(prompt).toHaveValue("Explain quantum computing. Use at most [number] words.");
  await expect(prompt).toBeFocused();
  await page.keyboard.type("90");
  await expect(prompt).toHaveValue("Explain quantum computing. Use at most 90 words.");

  await openTab(page, "Compare");
  await page.getByRole("button", { name: "Copy the first one" }).click();
  await field(page, "Second prompt").press("End");
  await field(page, "Second prompt").fill("Explain quantum computing. Use at most 30 words, for children.");
  await expect(page.getByText(/^Right is \d+ heavier/)).toBeVisible();
  await expect(page.locator(".diff ins").first()).toBeVisible();

  await openTab(page, "Shelf");
  await field(page, "Keep the prompt on the scale as").fill("My first");
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /My first/ })).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save all as JSON" }).click()]);
  expect(await readFile(await file.path(), "utf8")).toContain("Use at most 90 words.");
});

test("a failed request keeps the text, and the key stays in this tab", async ({ page }) => {
  const asked = await mockGemini(page);
  await page.goto("/compare");
  await field(page, "First prompt").fill("Say hello to {{name}}");
  await page.getByRole("button", { name: "Connect your key" }).click();
  await field(page, "API key").fill("test-key-123456");
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "Back to work" }).click();
  await field(page, "name").fill("Ravi");

  await page.getByRole("button", { name: "Run with Google" }).click();
  await expect(page.locator(".answer")).toContainText("Something went wrong while talking to the provider.");
  await expect(field(page, "First prompt")).toHaveValue("Say hello to {{name}}");
  await page.getByRole("button", { name: "Run with Google" }).click();
  // The answer is text. If it were HTML, the picture would be an element.
  await expect(page.locator(".answer")).toContainText("<img src=x onerror=alert(1)> Hello Ravi");
  await expect(page.locator(".answer img")).toHaveCount(0);
  await expect(page.locator(".answer")).toContainText("$0.0025, before tax");

  await openTab(page, "Improve");
  await field(page, "Your prompt").fill("Explain quantum computing");
  await page.getByRole("button", { name: "Rewrite with Google" }).click();
  await expect(page.locator(".rewrite")).toContainText("Please check: 3 was not in your prompt.");
  await page.getByRole("button", { name: "Take it" }).click();
  await expect(field(page, "Your prompt")).toHaveValue("Explain quantum computing in 3 sentences.");

  await openTab(page, "Weigh");
  await field(page, "Price for").selectOption("gemini-3.8-flash");
  await page.getByRole("button", { name: /Send the text to Google/ }).click();
  await expect(weightOn(page)).toContainText("1,234 tokens");

  expect(asked.every(({ url, key }) => key === "test-key-123456" && !url.includes("test-key"))).toBe(true);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, location.href]))).not.toContain("test-key");
  await page.reload();
  await expect(page.getByRole("button", { name: "Your key" })).toBeVisible();
});

test("the shutter closes for the night and stays closed", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Night: close the shutter, dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".shutter")).toBeHidden();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Day: open the shutter, light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("every page is accessible in both themes and fits phones and laptops", async ({ page }) => {
  test.setTimeout(400_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const problems: string[] = [];
  for (const theme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: theme });
    for (const path of PATHS) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      problems.push(...violations.map((item) => `${path} ${theme}: ${item.id} ${item.nodes[0].target}`));
      if (theme === "dark") continue;
      const { width, height } = page.viewportSize() ?? { width: 1280, height: 720 };
      for (const narrow of [340, 1024, 1440]) {
        await page.setViewportSize({ width: narrow, height: 700 });
        // A busy computer needs a moment until everything has its new size.
        const fits = page.waitForFunction((most) => document.documentElement.scrollWidth <= most, narrow, { timeout: 6000 });
        if (!(await fits.then(() => true, () => false))) problems.push(`${path} is wider than a window of ${narrow}`);
      }
      await page.setViewportSize({ width, height });
    }
  }
  expect(problems).toEqual([]);
});
