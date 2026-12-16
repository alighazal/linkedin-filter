# LinkedIn Feed Filter

![LinkedIn Feed Filter: before and after](docs/screenshot.png)

A small Chrome extension (Manifest V3) that hides the LinkedIn **home feed**. The rest of LinkedIn keeps
working: nav bar, messaging, notifications, jobs, profiles and the feed page's sidebars.

On `linkedin.com/feed/` it hides the "Start a post" box, the "Sort by" bar and all posts.
A short "Feed hidden by LinkedIn Feed Filter" note shows in their place.
Single-post pages (`/feed/update/...`) are left alone, so links to specific posts still work.

## Install (unpacked)

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (`linkedin-filter`).
4. Open or reload `https://www.linkedin.com/feed/`.

To update after editing the files, click the reload icon on the extension's card in
`chrome://extensions`, then reload LinkedIn.

The extension asks for no permissions beyond running on `https://www.linkedin.com/*`. It collects nothing.

## How it works

| File | Role |
|---|---|
| `manifest.json` | Injects `content.css` and `content.js` on every LinkedIn page at `document_start`, before the page paints, so the feed never flashes. |
| `content.js` | Adds the class `lf-hide-feed` to `<html>` only when the path is `/feed` or `/feed/`, and adds/removes the placeholder. LinkedIn changes pages without reloading, so a `MutationObserver` (batched to at most one check per animation frame) plus `popstate` re-checks the URL. |
| `content.css` | Hide rules, all scoped to `html.lf-hide-feed`, so nothing is hidden on other pages. |
| `icons/` | Toolbar/extension icons. |

## When LinkedIn changes its page structure

LinkedIn's class names are auto-generated and change often, so the extension relies on more stable hooks.
If the feed starts showing again:

1. Open `linkedin.com/feed/`, right-click a post → **Inspect**.
2. Walk up the tree to the element that wraps the whole feed column. Today that's
   `div[data-testid="mainFeed"]`, inside `section[aria-label="Primary content"]`.
3. Look for a `data-testid`, `aria-label`, `role` or other `data-*` attribute that identifies it, and avoid
   class names like `cvajv0`.
4. Add the new selector to the first rule in `content.css` (keep the `html.lf-hide-feed` prefix). If the
   placeholder's location changed, update `findMount()` in `content.js` too.
5. Reload the extension in `chrome://extensions` and reload LinkedIn.

`PLAN.md` → *Selectors* explains why each current selector was chosen.
