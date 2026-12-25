"use client";

import { useSyncExternalStore } from "react";
import { STORES } from "@/lib/links";

type Browser = keyof typeof STORES;

const NAMES: Record<Browser, string> = { chrome: "Chrome", edge: "Edge", firefox: "Firefox" };

const subscribe = () => () => {};
const detect = (): Browser =>
  /Edg\//.test(navigator.userAgent) ? "edge" : /Firefox\//.test(navigator.userAgent) ? "firefox" : "chrome";

/** Every store, with the visitor's own browser first. `compact` shows only that one. */
export function InstallButtons({ compact = false }: { compact?: boolean }) {
  const mine = useSyncExternalStore<Browser>(subscribe, detect, () => "chrome");
  const others = (Object.keys(NAMES) as Browser[]).filter((browser) => browser !== mine);

  return (
    <div className={compact ? "install install--compact" : "install"}>
      <a className="button" href={STORES[mine]}>
        Add to {NAMES[mine]}
      </a>
      {!compact &&
        others.map((browser) => (
          <a key={browser} className="button button--glass" href={STORES[browser]} aria-label={`Add to ${NAMES[browser]}`}>
            {NAMES[browser]}
          </a>
        ))}
    </div>
  );
}
