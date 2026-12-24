import type { Metadata } from "next";
import { SystemBuilder } from "@/components/build/system-builder";

export const metadata: Metadata = {
  title: "System prompt builder",
  description: "Put a system prompt together from blocks: role, task, facts, rules, tone, safety, example and answer format. See what each block weighs. Free, no account.",
  alternates: { canonical: "/build" },
};

export default function BuildPage() {
  return <SystemBuilder />;
}
