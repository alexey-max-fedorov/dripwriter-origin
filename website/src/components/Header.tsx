import Link from "next/link";
import { GITHUB } from "@/lib/links";
import { Logo } from "./Logo";

export function Header({ onGold = false }: { onGold?: boolean }) {
  return (
    <header className={onGold ? "header header--gold" : "header"}>
      <Link href="/" className="wordmark">
        {onGold ? <Logo drop="#000" page="#C9A84C" mark="#000" /> : <Logo />}
        <span>
          Clank<em>writer</em>
        </span>
      </Link>
      <nav aria-label="Main">
        <Link href="/#settings">Settings</Link>
        <Link href="/#install">Install</Link>
        <Link href="/api">API</Link>
        <Link href="/ai">Use with Claude</Link>
        <a href={GITHUB}>GitHub</a>
      </nav>
    </header>
  );
}
