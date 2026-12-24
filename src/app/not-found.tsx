import type { Metadata } from "next";
import Link from "next/link";
import { EmptyScale } from "@/components/scale/empty-scale";

export const metadata: Metadata = { title: "Nothing on the scale" };

export default function NotFound() {
  return (
    <main className="lost">
      <h1>This page weighs nothing.</h1>
      <p>There is no page at this address. It may have a typing mistake, or the page has moved.</p>
      <Link href="/" className="plate is-main">
        Back to the scale
      </Link>
      <EmptyScale />
    </main>
  );
}
