# LinkedIn Feed Filter — Chrome Extension Plan

## Goal
A Manifest V3 Chrome extension that removes the **home feed** (the posts list on
`linkedin.com/feed/`) and leaves the rest of LinkedIn (nav, messaging, jobs, profile,
notifications, the left profile card) working normally.

## Approach
- **No build step.** Plain `manifest.json` + `content.css` + `content.js`.
- **No hide-flash.** A content script with `run_at: "document_start"` injects CSS before the page paints.
- **Page-scoped hiding.** CSS rules apply only under `html.lf-hide-feed`. `content.js`
  turns that class on when `location.pathname` starts with `/feed` and off everywhere else.
- **SPA-aware.** LinkedIn navigates client-side, so content scripts are injected only on full page loads.
  The script matches all of `https://www.linkedin.com/*` and watches for URL changes
  (MutationObserver + light `location.href` check). It can't patch the page's `history`
  because it runs in the isolated world.
- **Stable selectors.** LinkedIn's class names are hashed and change often. Prefer landmark roles,
  `aria-*`, `data-*`, and structural position, found on the **live DOM**, not guessed.
- **Default scope:** hide the posts list *and* the "Start a post" box. In their place, show a small
  placeholder ("Feed hidden by LinkedIn Feed Filter"), so the page doesn't look broken.
- **Permissions:** none beyond the content-script host match.

## Files
```
manifest.json   MV3 manifest, one content_scripts entry
content.css     hide rules scoped to html.lf-hide-feed
content.js      route detection + class toggle + placeholder
icons/          (optional) 16/48/128 px icons
README.md       install (Load unpacked) + how it works
```

## Tasks
Each task should fit in one loop iteration. Do the first unchecked one, verify it, then tick it.

- [x] **1. Scaffold.** Create `manifest.json` (MV3, name, version 0.1.0, description,
      `content_scripts`: matches `https://www.linkedin.com/*`, `css: ["content.css"]`,
      `js: ["content.js"]`, `run_at: "document_start"`). Create stub `content.css`/`content.js`.
      Verify: `python3 -m json.tool manifest.json`.
- [x] **2. Discover selectors on the live DOM.** Use the claude-in-chrome skill to open
      `https://www.linkedin.com/feed/` in the user's logged-in Chrome. Identify the feed posts
      container, the "Start a post" box, and the sort/divider bar. Record each chosen selector and why
      it's stable in the *Selectors* section below. If not logged in or permission is denied → **stop the loop and ask the user**.
- [x] **3. CSS hide rules.** Write `content.css` using the recorded selectors, all prefixed with
      `html.lf-hide-feed`, `display: none !important`. Include a couple of fallback selectors.
- [x] **4. Route detection (content.js).** Toggle `lf-hide-feed` on `document.documentElement`
      based on `location.pathname` (`/feed` or `/feed/` only, not `/feed/update/...` single-post
      pages). Re-check on URL change via a MutationObserver on `document` plus `popstate`. Guard against
      running before `<html>` exists. Keep it cheap (no heavy work per mutation).
- [x] **5. Placeholder.** When hidden, insert one small placeholder element into the main column
      (idempotent, removed when leaving `/feed`). Style it in `content.css`.
- [x] **6. Verify on live LinkedIn.** Via claude-in-chrome, inject `content.css` + `content.js`
      into the feed tab. Confirm: posts hidden, placeholder shown, nav/messaging still work. Navigate to `/mynetwork/`
      and back to `/feed/` client-side, and confirm the class toggles correctly. Note any issues and fix them.
- [x] **7. Icons (optional, simple).** Generate simple 16/48/128 PNG icons (e.g. via a tiny script)
      and wire them into `manifest.json`. Skip if it causes trouble; icons aren't required.
- [x] **8. README.** Install steps (`chrome://extensions` → Developer mode → Load unpacked → pick
      this folder), what it hides, how to update selectors when LinkedIn changes its DOM.
- [x] **9. Final review.** Re-read all files and validate the manifest. Then **stop the loop** and hand
      off to the user: they do Load unpacked themselves.

### Stretch (not in the loop)
- Popup/options toggle with `chrome.storage.sync` to turn hiding on/off.
- Also hide "Promoted" posts / right-rail news on other pages.

## Selectors
Found on the live DOM, 2026-12-16. LinkedIn's current UI uses hashed utility classes (e.g. `cvajv0`), so class names are **unusable**.

DOM chain: `main#workspace` → … → `section[aria-label="Primary content"]` → `div[role="list"][data-testid="mainFeed"]` (`data-component-type="LazyColumn"`).

| What | Selector | Why it's stable enough |
|---|---|---|
| **Whole feed: Start-a-post box, sort bar, all posts** | `[data-testid="mainFeed"]` | Test IDs are kept for LinkedIn's own tests. Exactly one on the page. Verified that the "Start a post" box (`div[role=button][aria-label="Start a post"]`, inside the first `role=listitem`) and the "Sort by" bar are both **inside** it, so one rule hides all three. |
| Placeholder mount point | `main section[aria-label="Primary content"]` | Accessible landmark label. It is the feed's direct parent and its only child is the feed. |
| Fallback (feed) | `main section[aria-label="Primary content"] > [role="list"]` | Structure-based, in case the test ID is renamed. |
| Fallback (older LinkedIn UI) | `main .scaffold-finite-scroll`, `main [data-finite-scroll-hotkey-context="FEED"]` | Not on the current DOM. These come from the previous LinkedIn UI and are harmless if absent (unverified, best-effort). |

Left/right sidebars are `main aside[aria-label="Sidebar"]` and `main aside[aria-label="Aside"]`, and they stay visible.

## Log
_(each iteration appends one line: date, task, outcome)_
- 2026-12-16 — Task 1 scaffold: manifest.json + stub content.css/content.js created; manifest validates.
- 2026-12-16 — Task 2 blocked: Claude in Chrome tools not connected in this session; loop stopped, waiting on user.
- 2026-12-16 — Task 2 selectors: Claude in Chrome connected; found [data-testid="mainFeed"] wraps start-a-post + sort + posts; recorded in Selectors.
- 2026-12-16 — Task 3 CSS: content.css written; on live feed primary + structural fallback each match 1 element, legacy fallbacks 0, sidebars untouched.
- 2026-12-16 — Task 4 route detection: content.js toggles lf-hide-feed on /feed only (rAF-coalesced MutationObserver + popstate); node --check OK, 6/6 simulated-route checks pass.
- 2026-12-16 — Task 5 placeholder: #lf-feed-placeholder prepended to Primary content section on /feed, removed elsewhere, CSS-gated; 6/6 placeholder + 6/6 route checks pass (Node stubs in scratchpad).
- 2026-12-16 — Task 6 live verify: injected CSS+JS into logged-in /feed/ tab: feed display:none, 1 placeholder, sidebars + nav + messaging visible. Client-side nav to /mynetwork/grow/ (same document) → class off, placeholder removed; back to /feed/ → class on, placeholder shown. No fixes needed.
- 2026-12-16 — Task 7 icons: generated icons/icon{16,48,128}.png (blue square, feed lines, red strike) with stdlib Python; wired into manifest "icons"; manifest validates, all paths exist.
- 2026-12-16 — Task 8 README: install (Load unpacked), what is hidden, how it works, how to update selectors; references (mainFeed, findMount, document_start) checked against code.
- 2026-12-16 — Task 9 final review: manifest valid, 5/5 referenced files exist, no extra permissions, JS syntax OK, 12/12 Node checks pass; test tab closed. All tasks done; loop stopped. Remaining: user does Load unpacked.
