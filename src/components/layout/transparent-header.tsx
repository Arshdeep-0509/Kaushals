/**
 * Render on a page whose hero sits under the header (e.g. the home page). The header reads
 * this marker with CSS (:has), so it is transparent from the first paint, then turns solid
 * after 80px of scroll.
 */
export function TransparentHeader() {
  return <span hidden data-header-transparent="" />;
}
