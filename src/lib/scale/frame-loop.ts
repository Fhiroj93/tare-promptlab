/**
 * Calls `tick` on every frame while it returns true. It sleeps when there is nothing to do and when the tab is hidden,
 * so a page that lies still costs nothing.
 */
export class FrameLoop {
  private frame = 0;
  private last = 0;
  private readonly stop = new AbortController();

  constructor(private readonly tick: (seconds: number, now: number) => boolean) {
    document.addEventListener("visibilitychange", () => (document.hidden ? this.sleep() : this.wake()), { signal: this.stop.signal });
  }

  wake = () => {
    if (this.frame || document.hidden || this.stop.signal.aborted) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.run);
  };

  destroy() {
    this.stop.abort();
    this.sleep();
  }

  private sleep() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private readonly run = (now: number) => {
    const seconds = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = now;
    this.frame = 0;
    if (this.tick(seconds, now)) this.frame ||= requestAnimationFrame(this.run);
  };
}
