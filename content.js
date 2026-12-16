// LinkedIn Feed Filter: route detection.
// LinkedIn is a single-page app, so this script is injected once per full page load
// (on every linkedin.com page) and then follows client-side navigation itself.
// It toggles `lf-hide-feed` on <html>; content.css does the hiding.
(() => {
  'use strict';

  const CLASS = 'lf-hide-feed';
  const PLACEHOLDER_ID = 'lf-feed-placeholder';

  // Only the home feed: /feed or /feed/ (not /feed/update/... single-post pages).
  const isFeedPath = (path) => /^\/feed\/?$/.test(path);

  // Where the placeholder goes: the feed column (see PLAN.md → Selectors).
  function findMount() {
    const section = document.querySelector('main section[aria-label="Primary content"]');
    if (section) return section;
    const feed = document.querySelector('[data-testid="mainFeed"]');
    return feed ? feed.parentElement : null;
  }

  function syncPlaceholder(show) {
    const existing = document.getElementById(PLACEHOLDER_ID);
    if (!show) {
      if (existing) existing.remove();
      return;
    }
    const mount = findMount();
    if (!mount) return; // feed not rendered yet; a later mutation will retry
    if (existing && existing.parentElement === mount) return;
    if (existing) existing.remove(); // LinkedIn re-rendered the column; move it
    const el = document.createElement('div');
    el.id = PLACEHOLDER_ID;
    el.setAttribute('role', 'note');
    el.textContent = 'Feed hidden by LinkedIn Feed Filter';
    mount.prepend(el);
  }

  function apply() {
    const root = document.documentElement;
    if (!root) return;
    const want = isFeedPath(location.pathname);
    if (root.classList.contains(CLASS) !== want) {
      root.classList.toggle(CLASS, want);
    }
    syncPlaceholder(want);
  }

  // Coalesce bursts of DOM mutations into one check per animation frame.
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      apply();
    });
  }

  apply();
  // SPA navigation swaps page content, so DOM mutations are our "URL may have changed" signal.
  // The isolated world can't hook the page's history.pushState.
  new MutationObserver(schedule).observe(document, { childList: true, subtree: true });
  window.addEventListener('popstate', apply);
})();
