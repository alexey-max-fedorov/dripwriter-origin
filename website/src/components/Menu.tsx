"use client";

import Link from "next/link";
import { useRef } from "react";
import { NAV } from "@/lib/links";

/** The main links on small screens, in the browser's own popover. */
export function Menu() {
  const panel = useRef<HTMLElement>(null);

  return (
    <>
      <button type="button" className="menu-button" popoverTarget="menu">
        Menu
      </button>
      <nav ref={panel} id="menu" className="menu" popover="auto" aria-label="Menu">
        {NAV.map(({ href, label }) => (
          <Link key={href} href={href} onClick={() => panel.current?.hidePopover()}>
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
