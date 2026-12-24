"use client";

import { EmptyScale } from "@/components/scale/empty-scale";
import { site } from "@/config/site";

/** Shown when a part of the site stops working. Prompts on the shelf are not touched. */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <main className="lost">
      <h1>Something fell off the scale.</h1>
      <p>This part of the page stopped working. Trying again often helps. If it does not, please tell us what you did just before. Prompts on your shelf are safe.</p>
      <div className="row">
        <button type="button" className="plate is-main" onClick={retry}>
          Try again
        </button>
        <a className="plate" href={`${site.repo}/issues`}>
          Report a problem
        </a>
      </div>
      <EmptyScale />
    </main>
  );
}
