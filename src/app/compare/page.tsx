import type { Metadata } from "next";
import { Compare } from "@/components/compare/compare";

export const metadata: Metadata = {
  title: "Compare and test prompts",
  description: "Put two prompts on a balance: tokens, price and every changed word. Then run them with your own key and see the answers, the time and the cost side by side.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return <Compare />;
}
