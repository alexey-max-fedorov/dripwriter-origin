"use client";

import { useState } from "react";

export function CopyBlock({ text, tall = false }: { text: string; tall?: boolean }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="copy">
      <pre tabIndex={0} className={tall ? "copy__tall" : undefined}>
        <code>{text}</code>
      </pre>
      <button type="button" onClick={() => void copy()} aria-live="polite">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
