"use client";

import { useSyncExternalStore } from "react";
import { STORES } from "@/lib/links";

const subscribe = () => () => {};
const isEdge = () => /Edg\//.test(navigator.userAgent);

/** Both stores, with the visitor's own browser first. */
export function InstallButtons() {
  const edgeFirst = useSyncExternalStore(subscribe, isEdge, () => false);
  const chrome = { href: STORES.chrome, label: "Add to Chrome" };
  const edge = { href: STORES.edge, label: "Add to Edge" };
  const [main, other] = edgeFirst ? [edge, chrome] : [chrome, edge];

  return (
    <div className="install">
      <a className="button" href={main.href}>
        {main.label}
      </a>
      <a className="button button--quiet" href={other.href}>
        {other.label}
      </a>
    </div>
  );
}
