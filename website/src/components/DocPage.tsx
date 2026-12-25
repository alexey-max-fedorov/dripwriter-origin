import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { Markdown } from "./Markdown";

/** Reads a document from the repo root at build time. */
export function readRepoFile(path: string): string {
  return readFileSync(join(process.cwd(), "..", path), "utf8");
}

export function DocPage({ source, children }: { source?: string; children?: ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="doc">
        {children}
        {source && <Markdown source={source} />}
      </main>
      <Footer />
    </>
  );
}
