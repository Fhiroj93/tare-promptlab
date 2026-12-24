import type { Metadata } from "next";
import { JsonBuilder } from "@/components/build/json-builder";

export const metadata: Metadata = {
  title: "JSON output prompt generator",
  description: "List the fields you need and get a prompt that returns clean JSON, a JSON Schema for structured output, and a checker for the answers. Free, no account.",
  alternates: { canonical: "/build/json" },
};

export default function JsonPage() {
  return <JsonBuilder />;
}
