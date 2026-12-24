import type { Metadata } from "next";
import { Shelf } from "@/components/shelf/shelf";
import { shelf } from "@/data/shelf";
import { weighNow } from "@/lib/tokens/at-build";

export const metadata: Metadata = {
  title: "Prompt library",
  description: `${shelf.length} tested prompt templates for writing, learning, work, code and every day. Keep your own next to them and export them as JSON or Markdown. Free, no account.`,
  alternates: { canonical: "/shelf" },
};

export default function ShelfPage() {
  return <Shelf weights={Object.fromEntries(shelf.map(({ id, text }) => [id, weighNow(text).count]))} />;
}
