import type { Metadata } from "next";
import { PriceBoard } from "@/components/models/price-board";
import { models } from "@/data/models";

export const metadata: Metadata = {
  title: "Model comparison and prices",
  description: `Prices, context windows and answer limits of ${models.length} AI models, with the bill for your own prompt. Every number has a source and the day it was checked.`,
  alternates: { canonical: "/models" },
};

export default function ModelsPage() {
  return (
    <main className="models">
      <div className="page-head">
        <h1>What will it cost you?</h1>
        <p>The same work on {models.length} models, cheapest first. Change the numbers to match your use. Pick a model, and the whole shop calculates with it.</p>
      </div>
      <PriceBoard />
    </main>
  );
}
