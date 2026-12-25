import type { Metadata } from "next";
import Link from "next/link";
import { CopyBlock } from "@/components/CopyBlock";
import { DocPage } from "@/components/DocPage";
import { InstallButtons } from "@/components/InstallButtons";
import { CLAUDE_PROMPT, EXAMPLE_PROMPT, SHORTCUT_NAME, SHORTCUT_URL } from "@/lib/claude-shortcut";

export const metadata: Metadata = {
  title: "Use with Claude",
  description: "Let Claude in Chrome type into Google Docs, Canvas or any text box through Clankwriter.",
  alternates: { canonical: "/ai" }
};

export default function AiPage() {
  return (
    <DocPage>
      <h1>Use Clankwriter with Claude</h1>
      <p>
        Claude in Chrome can tell Clankwriter what to type and where. You need both extensions, and Claude in Chrome
        needs a paid Claude plan.
      </p>

      <h2>1. Install both extensions</h2>
      <InstallButtons />
      <p>
        Then add{" "}
        <a href="https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn">Claude in Chrome</a>.
      </p>

      <h2>2. Teach Claude the shortcut</h2>
      <p>Paste this into your address bar to open Claude’s shortcuts page:</p>
      <CopyBlock text={SHORTCUT_URL} />
      <p>
        Choose <strong>Create shortcut</strong> and give it this name:
      </p>
      <CopyBlock text={SHORTCUT_NAME} />
      <p>Paste this as the prompt, leave the rest blank and save it:</p>
      <CopyBlock text={CLAUDE_PROMPT} tall />

      <h2>3. Turn on API mode</h2>
      <p>
        Open the page you want to type into, open the Clankwriter popup, scroll to the bottom and turn on{" "}
        <strong>Enable API mode</strong>.
      </p>

      <h2>4. Ask Claude</h2>
      <p>Open Claude in Chrome on that page and tell it what to do. For example:</p>
      <CopyBlock text={EXAMPLE_PROMPT} />
      <p>
        Word on the web doesn’t work this way, so use the popup there. Writing your own script? See the{" "}
        <Link href="/api">API reference</Link>.
      </p>
    </DocPage>
  );
}
