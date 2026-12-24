"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { Copy } from "@/components/controls";
import { savePrompt } from "@/lib/shelf/saved";
import { changeOrder } from "@/lib/shop/order";

/** The finished prompt with everything one can do with it. */
export function Finished({ title, text, name, children }: { title: string; text: string; name: string; children?: React.ReactNode }) {
  const id = useId();
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <section className="finished" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <pre tabIndex={0}>{text || "Nothing in it yet. Fill in a block and it appears here."}</pre>
      <div className="row">
        <Copy text={text} isMain />
        <Link href="/improve" className="plate" onClick={() => text && changeOrder({ text })}>
          Check it
        </Link>
        <button type="button" className="plate" disabled={!text || saved === text} onClick={() => setSaved(savePrompt(name, text) ? text : null)}>
          {saved === text && text ? "On your shelf" : "Put on my shelf"}
        </button>
      </div>
      {children}
    </section>
  );
}
