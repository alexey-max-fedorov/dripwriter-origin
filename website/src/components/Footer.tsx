import Link from "next/link";
import { EMAIL, GITHUB, ISSUES, STORES } from "@/lib/links";
import { VERSION_TAG } from "@/lib/version";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__brand">
        <Link href="/" className="wordmark">
          <Logo size={40} />
          <span>
            Clank<em>writer</em>
          </span>
        </Link>
        <p>You paste it. It types it.</p>
      </div>
      <nav aria-label="Footer">
        <div>
          <h2>Get it</h2>
          <a href={STORES.chrome}>Chrome</a>
          <a href={STORES.edge}>Edge</a>
          <a href={STORES.firefox}>Firefox</a>
          <a href={GITHUB}>Source code</a>
        </div>
        <div>
          <h2>Build with it</h2>
          <Link href="/api">API reference</Link>
          <Link href="/ai">Use with Claude</Link>
        </div>
        <div>
          <h2>Help</h2>
          <a href={ISSUES}>Report a problem</a>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </div>
        <div>
          <h2>Legal</h2>
          <Link href="/privacy">Privacy</Link>
          <Link href="/license">License</Link>
        </div>
      </nav>
      <p className="footer__end">
        <span>
          © 2026 <a href="https://alexey-fedorov.com?utm_source=clankwriter&utm_medium=footer">Alexey Fedorov</a>. Free
          for noncommercial use.
        </span>
        <span>{VERSION_TAG}</span>
      </p>
    </footer>
  );
}
