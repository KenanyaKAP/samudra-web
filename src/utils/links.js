/**
 * Where a link typed in Site Content goes (a nav item's Path). Editors may
 * enter a page of this site ("/about"), a full address ("https://google.com",
 * "www.google.com", "google.com") or a mailto:/tel: link.
 *
 * Returns { href, spa, newTab }:
 *  - spa:    a page of this app, opened inside it with the page fade
 *  - newTab: the item's "Open in new tab" box is ticked ("1")
 */
export function resolveLink(path, openInNewTab = "") {
  let href = String(path ?? "").trim();
  let spa = false;

  if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith("//")) {
    // Has a scheme (https:, mailto:, tel:) or is protocol-relative.
  } else if (/^[^/\s]+\.[a-z]{2,}(?:[/?#:]|$)/i.test(href)) {
    // "www.google.com", "google.com/maps": an address without its https://.
    href = `https://${href}`;
  } else {
    // A page of this site; "about" means "/about", not a path relative to
    // whatever page is open.
    href = href.startsWith("/") ? href : `/${href}`;
    spa = true;
  }

  // A full address of this very site is one of its pages.
  if (!spa && /^(https?:)?\/\//i.test(href)) {
    try {
      const url = new URL(href, window.location.href);
      if (url.origin === window.location.origin) {
        href = url.pathname + url.search + url.hash;
        spa = true;
      }
    } catch {
      // Not a valid URL: leave it as typed.
    }
  }

  // WordPress itself (/wp-admin, /wp-content/uploads/…) and files such as a
  // PDF are served by the server, not by the app.
  if (spa && (/^\/wp-/i.test(href) || /\.[a-z\d]{2,5}(?:[?#]|$)/i.test(href))) {
    spa = false;
  }

  const newTab = openInNewTab === "1" || openInNewTab === true;

  return { href, spa, newTab };
}

/** The path part of an app link, for comparing with the current page. */
export function linkPathname(href) {
  return href.split(/[?#]/)[0] || "/";
}
