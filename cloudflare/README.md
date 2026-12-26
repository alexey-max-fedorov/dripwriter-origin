# Cloudflare setup

DNS for dripwriter.org, clankwriter.com and clankwriter.org is on Cloudflare. All three are registered at Namecheap.

## dripwriter.org

- DNS is hosted on Cloudflare (Free plan); registrar is Namecheap with custom nameservers pointing at Cloudflare.
- The apex serves the Pages project `dripwriter-legacy` (see below). `www` redirects to the apex with a redirect rule.
- `chrome`, `edge`, `firefox`, `extension` are proxied dummy `A 192.0.2.1` records; the Worker `dripwriter-redirects` (`redirects-worker.js`) is bound by per-host routes `<sub>.dripwriter.org/*` and returns 301 (302 for `extension`, since it depends on the browser).

| Host | Destination |
|---|---|
| chrome.dripwriter.org | Chrome Web Store listing |
| edge.dripwriter.org | Edge Add-ons listing |
| firefox.dripwriter.org | Firefox AMO listing |
| extension.dripwriter.org | The listing for the visitor's browser (Chrome unless it's Edge or Firefox) |

Full destinations are in `redirects-worker.js`. Deploy: PUT `/accounts/{id}/workers/scripts/dripwriter-redirects` (module, main_module `index.js`).

## Pages project: dripwriter-legacy

Serves `legacy/` at dripwriter.org. Connected to this GitHub repo: a push to `master` that touches `legacy/` deploys to production, and other branches get a preview URL.

| Setting | Value |
|---|---|
| Root directory | repo root (the pnpm lockfile lives there) |
| Build command | `pnpm install --frozen-lockfile --filter dripwriter-origin-website && pnpm --filter dripwriter-origin-website build` |
| Output directory | `legacy/out` |
| Watch paths | `legacy/*` |
| Environment | `NODE_VERSION=22`, `PNPM_VERSION=12.30.1`, `SKIP_DEPENDENCY_INSTALL=1` |

## Redirect rules

`support`, `contact`, `gh`, `github`, `privacy`, `api`, `ai` and `www` are proxied records handled by Single Redirect rules in the Cloudflare dashboard (Rules > Redirect Rules).

## clankwriter.com

The Pages project `clankwriter` serves `website/`, connected to this repo the same way as `dripwriter-legacy`.

| Setting | Value |
|---|---|
| Root directory | repo root |
| Build command | `pnpm install --frozen-lockfile --filter clankwriter-website && pnpm --filter clankwriter-website build` |
| Output directory | `website/out` |
| Watch paths | `website/*`, `src/lib/*`, `src/types.ts`, `meta/*`, `assets/*`, `LICENSE` |
| Environment | same as `dripwriter-legacy` |

`www.clankwriter.com`, `clankwriter.org` and `www.clankwriter.org` redirect to `https://clankwriter.com` with Single Redirect rules.
