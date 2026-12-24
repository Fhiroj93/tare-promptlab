"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { tabs } from "@/config/tools";

/** The six tabs, hanging from the rail like price tags in a shop window. */
export function Tags() {
  const path = usePathname();
  const isOpen = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
  return (
    <nav className="tags" aria-label="Tools">
      {tabs.map(({ href, name }) => (
        <Link key={href} href={href} className="tag" aria-current={isOpen(href) ? "page" : undefined}>
          <span>{name}</span>
        </Link>
      ))}
    </nav>
  );
}
