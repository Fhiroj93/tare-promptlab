/** A number on a spring: it is pulled to its goal and may swing past it. */
export class Spring {
  speed = 0;

  constructor(
    public value: number,
    private readonly stiffness: number,
    private readonly damping: number,
    public goal = value,
  ) {}

  /** Small steps, so that a slow frame never makes it explode. */
  advance(seconds: number) {
    const steps = Math.max(1, Math.ceil(seconds / 0.004));
    const time = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.speed += ((this.goal - this.value) * this.stiffness - this.speed * this.damping) * time;
      this.value += this.speed * time;
    }
  }

  isStill(precision: number) {
    return Math.abs(this.goal - this.value) < precision && Math.abs(this.speed) < precision * 6;
  }

  rest(value = this.goal) {
    this.value = this.goal = value;
    this.speed = 0;
  }
}

export const prefersCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
