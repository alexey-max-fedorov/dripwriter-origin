import Link from "next/link";
import { EMAIL, GITHUB, ISSUES } from "@/lib/links";
import { VERSION_TAG } from "@/lib/version";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__brand">
        <Logo size={44} />
        <p>
          © 2026 Alexey Fedorov. Free for noncommercial use.
          <br />
          {VERSION_TAG}
        </p>
      </div>
      <nav aria-label="Footer">
        <Link href="/api">API reference</Link>
        <Link href="/ai">Use with Claude</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/license">License</Link>
        <a href={GITHUB}>Source code</a>
        <a href={ISSUES}>Report a problem</a>
        <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        <a href="https://alexey-fedorov.com?utm_source=clankwriter&utm_medium=footer">alexey-fedorov.com</a>
      </nav>
    </footer>
  );
}
