// Cloudflare Worker "dripwriter-redirects": redirects for store subdomains.
// extension.dripwriter.org picks the store for the visitor's browser; the others are fixed.
// Routes (zone dripwriter.org): chrome/edge/firefox/extension.dripwriter.org/*
const MAP = {
  "chrome.dripwriter.org": "https://chromewebstore.google.com/detail/cnkagcdjffdfjemggoeaibjlhoeckmgh?utm_source=chrome.dripwriter.org",
  "edge.dripwriter.org": "https://microsoftedge.microsoft.com/addons/detail/dripwriter-origin/iglhighcgeehoobmdimegicldnchcaoh?utm_source=edge.dripwriter.org",
  "firefox.dripwriter.org": "https://addons.mozilla.org/en-US/firefox/addon/3013416/?utm_source=firefox.dripwriter.org",
};

function storeFor(userAgent) {
  if (/Edg\//.test(userAgent)) return "edge.dripwriter.org";
  if (/Firefox\//.test(userAgent)) return "firefox.dripwriter.org";
  return "chrome.dripwriter.org";
}

export default {
  async fetch(request) {
    const host = new URL(request.url).hostname.toLowerCase();
    if (host === "dripwriter.org" || host === "www.dripwriter.org") return fetch(request);
    if (host === "extension.dripwriter.org") {
      const dest = new URL(MAP[storeFor(request.headers.get("user-agent") ?? "")]);
      dest.searchParams.set("utm_source", host);
      // Temporary and uncached, because the answer depends on the browser.
      return new Response(null, { status: 302, headers: { location: dest.href, "cache-control": "no-store" } });
    }
    const dest = MAP[host];
    if (dest) return Response.redirect(dest, 301);
    return new Response("Not found", { status: 404 });
  },
};
