import type { Metadata } from "next";
import Link from "next/link";
import { DocPage } from "@/components/DocPage";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <DocPage>
      <h1>That page got backspaced</h1>
      <p>
        There’s nothing at this address. Try the <Link href="/">home page</Link> or the{" "}
        <Link href="/api">API reference</Link>.
      </p>
    </DocPage>
  );
}
