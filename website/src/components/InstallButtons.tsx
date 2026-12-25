"use client";

import { useSyncExternalStore } from "react";
import { STORES } from "@/lib/links";

const subscribe = () => () => {};
const isEdge = () => /Edg\//.test(navigator.userAgent);

/** Both stores, with the visitor's own browser first. `compact` shows only that one. */
export function InstallButtons({ compact = false }: { compact?: boolean }) {
  const edgeFirst = useSyncExternalStore(subscribe, isEdge, () => false);
  const chrome = { href: STORES.chrome, label: "Add to Chrome" };
  const edge = { href: STORES.edge, label: "Add to Edge" };
  const [main, other] = edgeFirst ? [edge, chrome] : [chrome, edge];

  return (
    <div className={compact ? "install install--compact" : "install"}>
      <a className="button" href={main.href}>
        {main.label}
      </a>
      {!compact && (
        <a className="button button--glass" href={other.href}>
          {other.label}
        </a>
      )}
    </div>
  );
}
