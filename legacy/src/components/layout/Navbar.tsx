"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { InstallButton } from "@/components/ui/InstallButton";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "V3", href: "/v3", gold: true },
  { label: "Features", href: "/#features" },
  { label: "Install", href: "/#install" },
  { label: "GitHub", href: "https://github.com/alexey-max-fedorov/dripwriter-origin", external: true },
  { label: "Support", href: "https://github.com/alexey-max-fedorov/dripwriter-origin/issues", external: true },
  { label: "Dripwriter + AI", href: "/ai", gold: true }
];

function RenameNotice() {
  return (
    <p className="min-h-10 flex items-center justify-center px-4 py-2 bg-[#141414] border-b border-[#c9a84c]/40 text-center text-xs sm:text-sm text-[#d8d8d8]">
      <span>
        As of December 25, 2026, Dripwriter Origin is now{" "}
        <a
          href="https://clankwriter.com"
          className="font-semibold text-[#c9a84c] underline underline-offset-2 hover:text-[#e2c97e] transition-colors"
        >
          Clankwriter
        </a>
      </span>
    </p>
  );
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-40 transition-all duration-300",
        scrolled
          ? "bg-black/90 backdrop-blur-md border-b border-[#1a1a1a]"
          : "bg-transparent"
      )}
    >
      <RenameNotice />
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-3 group" aria-label="Dripwriter Origin home">
            <Image
              src="/logo.png"
              alt=""
              width={36}
              height={36}
              className="rounded-md"
              priority
            />
            <span
              className="text-xl font-semibold text-white group-hover:text-[#c9a84c] transition-colors"
              style={{ fontFamily: "var(--font-playfair-display)" }}
            >
              Dripwriter Origin
            </span>
          </Link>
          <Link
            href="/v3"
            aria-label="Dripwriter Origin v3 — what's new"
            className="text-xl font-semibold text-[#c9a84c] hover:text-[#e2c97e] transition-colors"
            style={{ fontFamily: "var(--font-playfair-display)" }}
          >
            v3
          </Link>
        </div>

        <div className="hidden lg:flex items-center gap-8">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className={
                link.gold
                  ? "text-sm text-[#c9a84c] hover:text-[#e2c97e] tracking-wide transition-colors font-medium"
                  : "text-sm text-[#a0a0a0] hover:text-white tracking-wide transition-colors"
              }
            >
              {link.label}
            </a>
          ))}
          <InstallButton variant="primary" size="sm" />
        </div>

        <button
          className="lg:hidden text-white p-2"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {open && (
        <div className="lg:hidden bg-black/95 backdrop-blur-md border-t border-[#1a1a1a]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className={
                  link.gold
                    ? "text-base text-[#c9a84c] hover:text-[#e2c97e] tracking-wide font-medium"
                    : "text-base text-[#a0a0a0] hover:text-white tracking-wide"
                }
              >
                {link.label}
              </a>
            ))}
            <InstallButton variant="primary" size="md" className="mt-2" />
          </div>
        </div>
      )}
    </header>
  );
}
