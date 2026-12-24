import type { Metadata } from "next";
import { Improve } from "@/components/improve/improve";

export const metadata: Metadata = {
  title: "Prompt optimizer",
  description: "Paste a prompt and see what a model has to guess. Free checks in your browser, each with a fix. With your own key a model rewrites it and you see every change.",
  alternates: { canonical: "/improve" },
};

export default function ImprovePage() {
  return <Improve />;
}
