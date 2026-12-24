# Tare

Weigh your prompt before you pay for it: tokens, price, share of the context window, and how to make the prompt better.

| Day | Night |
| --- | --- |
| ![The scale by day](docs/light.png) | ![The scale by night](docs/dark.png) |

**Live: https://tare-promptlab.vercel.app**

## What it does

| Tool | Where | Needs a key |
| --- | --- | --- |
| Token counter: each token falls on a scale as a tile | [Weigh](https://tare-promptlab.vercel.app/) | no |
| Context window estimator: will prompt, files, chat and answer fit? | [Weigh](https://tare-promptlab.vercel.app/#fit) | no |
| Prompt optimizer: rules that point at a place, say why, and offer a fix | [Improve](https://tare-promptlab.vercel.app/improve) | no |
| AI rewrite that shows every changed word | [Improve](https://tare-promptlab.vercel.app/improve) | yes |
| Prompt comparison on a balance | [Compare](https://tare-promptlab.vercel.app/compare) | no |
| Prompt testing playground with `{{variables}}`, time, tokens and cost | [Compare](https://tare-promptlab.vercel.app/compare#run) | yes |
| System prompt builder | [Build](https://tare-promptlab.vercel.app/build) | no |
| JSON output prompt generator with JSON Schema and a checker for answers | [Build](https://tare-promptlab.vercel.app/build/json) | no |
| Model comparison: 18 models, sorted by the bill for your use | [Models](https://tare-promptlab.vercel.app/models) | no |
| Prompt library: 25 prompts, your own next to them, export as JSON or Markdown | [Shelf](https://tare-promptlab.vercel.app/shelf) | no |

## How it works

**Counting.** Text is cut with `o200k_base`, OpenAI's public tokenizer, in a web worker. It is about 1 MB and is only loaded when a text needs it. A megabyte of text is weighed in about a second.

| Models | What you see | Why |
| --- | --- | --- |
| GPT-5.4 mini, gpt-oss | exact | OpenAI's public list names the tokenizer of these models |
| GPT-6 | estimate | OpenAI has not said how GPT-6 cuts text. Nine texts we compared with GPT-6 Luna on 24 December 2026 all matched |
| Gemini | estimate, usually within 10% | fitted to 18 texts that we counted with Google's own counter on 24 December 2026 |
| Claude | estimate, up to 25% off, more for other scripts | Anthropic keeps its tokenizer private. The factors follow the sizes in its documentation |
| DeepSeek | estimate, up to 25% off | not measured |

With your own key, the maker's own counter gives the exact number for OpenAI, Google and Anthropic models.

**Prices** are in [`src/data/models.ts`](src/data/models.ts), each with a link to the official page and the day it was checked. A price can have a start date, so an announced change happens on its day by itself. Costs are estimates before tax.

**The score** on the Improve tab starts at 100 and is a set of five weights: goal 30, material 20, shape 20, wording 20, safety 10. Every note says how many points it takes away. Nothing is taken away for being short. The wording rules know only English. For other languages there is no score, but hidden characters, secrets and long codes are still found.

**The scale** is a small physics engine of its own (boxes in a bowl, sequential impulses). When everything lies still, it stops and uses no processor time.

## Privacy

Your prompts stay in your browser. There is no account, no database, no cookies and no analytics. If you connect your own API key, it goes straight from your browser to the provider and never to our server. It is gone when you reload the page. Prompts on your shelf are stored in this browser only.

## Run it on your computer

You need Node 22 or newer and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/Fhiroj93/tare-promptlab.git
cd tare-promptlab
pnpm install
pnpm dev
```

`pnpm check` runs the linter, types, unit tests and the build. `pnpm e2e` runs the browser tests after a build.

There are no environment variables.

## Put your own copy online

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Fhiroj93/tare-promptlab)

## Where things are

```
src/data        models and prices, the shelf, samples, building blocks
src/lib/tokens  tokenizer worker, cutting, estimates
src/lib/scale   physics, painting and motion of the scales
src/lib/review  the rules behind the score
src/lib/ai      talking to AI providers with the visitor's key
src/components  what you see, one folder per tab
tests, e2e      unit tests and browser tests
```

## Good first contributions

- A price changed? Correct it in `src/data/models.ts` with the link and the day.
- Add a prompt to `src/data/shelf.ts`. A test checks that it passes our own review.
- Teach the review a new vague word in `src/lib/review/words.ts`.

More ideas are in [ROADMAP.md](ROADMAP.md). How to start is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). The lettering is Caprasimo and DM Mono, both under the SIL Open Font License. The tokenizer is [gpt-tokenizer](https://github.com/niieani/gpt-tokenizer), MIT.

Made by [Fhiroj Shaik](https://github.com/Fhiroj93), who also makes [free AI courses](https://learn-with-fhiroj-courses.netlify.app/).
