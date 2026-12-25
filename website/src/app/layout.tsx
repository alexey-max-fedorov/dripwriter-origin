import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { SITE } from "@/lib/links";
import "./globals.css";

const serif = localFont({
  variable: "--serif",
  src: [
    { path: "../../../assets/fonts/LibreBaskerville-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../../assets/fonts/LibreBaskerville-Italic.woff2", weight: "400", style: "italic" },
    { path: "../../../assets/fonts/LibreBaskerville-Bold.woff2", weight: "700", style: "normal" }
  ]
});

const mono = localFont({
  variable: "--mono",
  src: [
    { path: "../../../assets/fonts/IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../../assets/fonts/IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" }
  ]
});

const title = "Clankwriter: Human-Like Auto Typer for Google Docs and More";
const description =
  "A free browser extension that types your text into Google Docs, Word on the web, Canvas or any text box, one key at a time, with natural speed, typos and pauses.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: title, template: "%s | Clankwriter" },
  description,
  openGraph: {
    title,
    description,
    siteName: "Clankwriter",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Clankwriter. You paste it. It types it." }]
  },
  twitter: { card: "summary_large_image" }
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
