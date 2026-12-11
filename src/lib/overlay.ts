/**
 * Marks the document while a site modal (mobile menu, image lightbox) is open
 * by setting `data-overlay-open` on `<html>`. Global CSS uses it to hide the
 * vendor chat launcher, which sits at a maximal z-index outside React's tree
 * and would otherwise float above, and stay clickable over, the modal.
 *
 * Counts nested openers so closing one overlay never unmarks another.
 * Returns a cleanup that releases this opener.
 */
let openCount = 0;

export function markOverlayOpen(): () => void {
  openCount += 1;
  document.documentElement.setAttribute("data-overlay-open", "");
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openCount = Math.max(0, openCount - 1);
    if (openCount === 0) document.documentElement.removeAttribute("data-overlay-open");
  };
}
