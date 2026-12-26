"use client";

import { useEffect, useState } from "react";

export type Browser = "chrome" | "edge" | "firefox" | "other";

export interface BrowserInfo {
  browser: Browser;
  storeLabel: string;
  storeUrl: string;
}

function detect(ua: string): Browser {
  if (/Edg\//i.test(ua)) return "edge";
  if (/Firefox\//i.test(ua)) return "firefox";
  if (/Chrome\//i.test(ua)) return "chrome";
  return "other";
}

const labels: Record<Browser, string> = {
  chrome: "Chrome Web Store",
  edge: "Edge Add-Ons",
  firefox: "Mozilla Add-Ons",
  other: "Chrome Web Store",
};

/** The Clankwriter store listings, same as on clankwriter.com. */
const CHROME_STORE = "https://chromewebstore.google.com/detail/cnkagcdjffdfjemggoeaibjlhoeckmgh";

const urls: Record<Browser, string> = {
  chrome: CHROME_STORE,
  edge: "https://microsoftedge.microsoft.com/addons/detail/iglhighcgeehoobmdimegicldnchcaoh",
  firefox: "https://addons.mozilla.org/firefox/addon/clankwriter/",
  other: CHROME_STORE,
};

export function useBrowser(): BrowserInfo {
  const [browser, setBrowser] = useState<Browser>("chrome");

  useEffect(() => {
    setBrowser(detect(navigator.userAgent));
  }, []);

  return { browser, storeLabel: labels[browser], storeUrl: urls[browser] };
}
