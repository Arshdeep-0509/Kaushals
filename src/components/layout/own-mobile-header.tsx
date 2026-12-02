/**
 * Render on a page that brings its own mobile header (the product page). Below md the site
 * header and announcement bar hide via CSS (`:root:has([data-own-mobile-header])`), so the
 * first paint is right and nothing shifts. Tablet and desktop keep the site header.
 */
export function OwnMobileHeader() {
  return <span hidden data-own-mobile-header="" />;
}
