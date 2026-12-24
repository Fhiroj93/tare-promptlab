import Link from "next/link";
import { site } from "@/config/site";
import { KeyButton } from "./key-button";
import { Shutter } from "./shutter";
import { Tags } from "./tags";

export function Header() {
  return (
    <header className="rail">
      <a className="skip" href="#main">
        Skip to the tool
      </a>
      <Link href="/" className="brand" aria-label="Tare, start page">
        Tare
      </Link>
      <Tags />
      <div className="rail-end">
        <KeyButton />
        <a href={site.repo} className="rail-link">
          GitHub
        </a>
        <Shutter />
      </div>
    </header>
  );
}
