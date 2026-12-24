import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Your prompts are counted, checked and saved in your own browser. What this site keeps, what it never sees, and what happens when you use your own API key.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  return (
    <main className="plain">
      <h1>What we know about you: nothing.</h1>
      <h2>Your prompts</h2>
      <p>Counting, checking, comparing and building happen in your browser. Your text is not sent to us. We have no accounts and no database, so there is nothing we could look at. Reload the page and the text on the scale is gone.</p>
      <h2>What stays in this browser</h2>
      <ul>
        <li>Prompts you put on your shelf. They are stored on this device until you throw them away or clear the data of this site.</li>
        <li>Whether you like the shop open or closed, that is light or dark.</li>
      </ul>
      <h2>Your API key</h2>
      <p>You need a key only for three things: to run a prompt, to let a model rewrite it, and to get the exact count of a model whose tokenizer is private. The key is kept in the open tab and is gone when you reload. If you tick “Remember until I close this tab”, it is gone when you close the tab. “Forget key” removes it at once. It is never part of an address and never written to a log.</p>
      <p>Your key goes straight from this browser to the provider you picked. It is never sent to our server.</p>
      <h2>What a provider gets</h2>
      <p>Only when you press a button that names the provider, your browser sends it the prompt and your key. From there on, the rules of that provider count: </p>
      <ul>
        <li>
          <a href="https://policies.google.com/privacy">Google</a>. With a free key, Google may use what you send to improve its products.
        </li>
        <li>
          <a href="https://openai.com/policies/privacy-policy/">OpenAI</a>. We ask it not to store the conversation in your account.
        </li>
        <li>
          <a href="https://www.anthropic.com/legal/privacy">Anthropic</a>
        </li>
        <li>For an address of your own, the rules of whoever runs it.</li>
      </ul>
      <h2>What we do not use</h2>
      <p>
        No cookies, no analytics, no adverts, no fonts or scripts from other companies. The site is hosted by Vercel. Like every web host, it sees technical data such as your IP address when your browser asks for a page. We do not use it.
      </p>
      <p>
        The code is public, so you can <a href={site.repo}>check all of this</a>. If something is unclear, <a href={`mailto:${site.author.email}`}>write to us</a>.
      </p>
    </main>
  );
}
