import { Tiles } from "@/components/tiles";
import { sentences, words } from "@/data/lesson";
import { packed, weighNow } from "@/lib/tokens/at-build";
import { TryWord } from "./try-word";

/** What a token is, with real cuts instead of a definition. Everything here is weighed when the site is built. */
export function Lesson() {
  return (
    <section className="lesson" aria-labelledby="lesson-title">
      <div className="lesson-text">
        <h2 id="lesson-title">What is a token?</h2>
        <p>Models do not read letters or words. They read pieces, always cut in the same way, and every piece has a number. Such a piece is a token. You pay per token, and the window is measured in tokens.</p>
        <p>Common words are one piece. Rare words, names and long numbers break into several. That is why a model finds it hard to count the letters in a word: it never sees them.</p>
      </div>
      <TryWord weighed={words.map(packed)} />
      <div className="lesson-rows">
        <h3>One question, four weights</h3>
        <ul>
          {sentences.map(({ language, code, text }) => {
            const weighing = weighNow(text);
            return (
              <li key={code}>
                <span>{language}</span> <b>{weighing.count}</b>
                <div lang={code}>
                  <Tiles weighing={weighing} text={text} />
                </div>
              </li>
            );
          })}
        </ul>
        <p>Cut with o200k, the tokenizer of GPT-5. A dot stands for a space. When a letter needs several tokens, the tile says which part it is.</p>
      </div>
    </section>
  );
}
