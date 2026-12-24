import { Fit } from "@/components/weigh/fit";
import { Lesson } from "@/components/weigh/lesson";
import { Weigh } from "@/components/weigh/weigh";
import { models } from "@/data/models";
import { samples } from "@/data/samples";
import { packed, weighNow } from "@/lib/tokens/at-build";

/** Everyday English, to say how many tokens a page has. */
const { count, mix, words } = weighNow(samples[3].text);

export default function Home() {
  return (
    <main>
      <section className="shop" aria-labelledby="sign">
        <Weigh weighed={samples.map(({ text }) => packed(text))} />
        <div className="counter">
          <h1 id="sign">Weigh your prompt before you pay for it.</h1>
          <p>Tare counts the tokens, shows the price on {models.length} models, finds what makes a prompt weak and helps you fix it. Free, no account. Your text stays in this browser.</p>
        </div>
      </section>
      <Fit page={{ count, mix, words }} />
      <Lesson />
    </main>
  );
}
