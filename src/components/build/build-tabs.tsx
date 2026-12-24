import Link from "next/link";

/** The two things this tab builds. */
export function BuildTabs({ open }: { open: "system" | "json" }) {
  return (
    <nav className="build-tabs" aria-label="What to build">
      <Link href="/build" aria-current={open === "system" ? "page" : undefined}>
        System prompt
      </Link>
      <Link href="/build/json" aria-current={open === "json" ? "page" : undefined}>
        JSON answers
      </Link>
    </nav>
  );
}
