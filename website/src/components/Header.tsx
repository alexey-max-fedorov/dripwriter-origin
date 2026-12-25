import Link from "next/link";
import { NAV } from "@/lib/links";
import { InstallButtons } from "./InstallButtons";
import { Logo } from "./Logo";
import { Menu } from "./Menu";

export function Header() {
  return (
    <header className="header">
      <Link href="/" className="wordmark">
        <Logo size={34} />
        <span>
          Clank<em>writer</em>
        </span>
      </Link>
      <nav className="header__nav" aria-label="Main">
        {NAV.map(({ href, label }) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
      <InstallButtons compact />
      <Menu />
    </header>
  );
}
