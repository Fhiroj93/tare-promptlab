import type { Packed } from "./at-build";
import type { Weighing } from "./types";
import { unpack } from "./unpack";

type Done = (weighing: Weighing | null) => void;

/**
 * One tokenizer for the whole page, in its own thread. It has a word list of about one megabyte, so it is loaded
 * when the first text needs it. Every scale has a place in the queue, and only its newest text counts.
 */
class Counter {
  private worker: Worker | null = null;
  private turn = 0;
  private working: { place: string; done: Done } | null = null;
  private readonly queue = new Map<string, { text: string; done: Done }>();
  /** The last few answers, so that changing tabs does not weigh the same text again. */
  private readonly known = new Map<string, Weighing>();
  isBroken = false;
  /** The tokenizer itself has answered at least once. Answers from the build do not count. */
  isReady = false;
  private readonly waiting = new Set<() => void>();

  readonly whenReady = (listener: () => void) => {
    this.waiting.add(listener);
    return () => void this.waiting.delete(listener);
  };

  /** Returns the answer at once when it is known. Otherwise `done` is called later, or never when a newer text comes. */
  weigh(place: string, text: string, done: Done): Weighing | null {
    const found = this.known.get(text);
    if (found) {
      this.queue.delete(place);
      if (this.working?.place === place) this.working.done = () => {};
      return found;
    }
    if (this.working?.place === place) this.working.done = () => {};
    this.queue.set(place, { text, done });
    this.next();
    return null;
  }

  remember(text: string, weighing: Weighing) {
    if (text.length > 400_000) this.known.clear();
    this.known.set(text, weighing);
    if (this.known.size > 24) this.known.delete(this.known.keys().next().value as string);
  }

  /** Takes over what was weighed when the site was built. Doing it twice changes nothing. */
  rememberAll(texts: readonly string[], weighed: readonly Packed[]): Weighing[] {
    return weighed.map((packed, i) => {
      const weighing = this.known.get(texts[i]) ?? unpack(packed);
      this.remember(texts[i], weighing);
      return weighing;
    });
  }

  private next(): void {
    if (this.working || !this.queue.size) return;
    const [place, { text, done }] = this.queue.entries().next().value as [string, { text: string; done: Done }];
    this.queue.delete(place);
    // Two scales on one page often weigh the same text. The first answer serves both.
    const found = this.known.get(text);
    if (found) {
      done(found);
      return this.next();
    }
    this.working = { place, done };
    const turn = ++this.turn;
    try {
      this.worker ??= new Worker(new URL("./tokens.worker.ts", import.meta.url));
    } catch {
      return this.fail();
    }
    this.worker.onmessage = ({ data }: MessageEvent<{ turn: number; weighing: Weighing }>) => {
      if (data.turn !== turn) return;
      this.isBroken = false;
      if (!this.isReady) {
        this.isReady = true;
        for (const listener of this.waiting) listener();
      }
      this.remember(text, data.weighing);
      this.finish(data.weighing);
    };
    this.worker.onerror = (event) => {
      event.preventDefault();
      this.fail();
    };
    this.worker.postMessage({ turn, text });
  }

  private finish(weighing: Weighing | null) {
    const job = this.working;
    this.working = null;
    job?.done(weighing);
    this.next();
  }

  private fail() {
    this.worker?.terminate();
    this.worker = null;
    this.isBroken = true;
    this.finish(null);
  }
}

export const counter = new Counter();
