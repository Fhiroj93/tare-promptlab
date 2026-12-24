import Link from "next/link";
import { contactLinks, site } from "@/config/site";
import { tools } from "@/config/tools";

/** The price list on the wall of the shop. Everything on it is free. */
export function Footer() {
  return (
    <footer className="board">
      <div className="board-list">
        <h2>Price list</h2>
        <ul>
          {tools.map(({ name, href, price }) => (
            <li key={name}>
              <Link href={href}>
                <span>{name}</span>
                <span>{price}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="board-small">
        <p>
          Made by <a href={site.author.github}>{site.author.name}</a>. Free and open source under the MIT licence. Your prompts stay in this browser.
        </p>
        <ul>
          <li>
            <Link href="/privacy">Privacy</Link>
          </li>
          <li>
            <a href={`${site.repo}/issues`}>Report a problem</a>
          </li>
          <li>
            <a href={site.repo}>Source code</a>
          </li>
          {contactLinks.map(({ label, href }) => (
            <li key={label}>
              <a href={href}>{label}</a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
