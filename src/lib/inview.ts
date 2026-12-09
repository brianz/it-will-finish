/**
 * Svelte action: calls `callback` once, the first time 30% of the node is on screen.
 * Used to autoplay each demo when the reader reaches it.
 *   <div use:inview={() => start(true)}>
 */
export function inview(node: Element, callback: () => void) {
  if (typeof IntersectionObserver === 'undefined') {
    callback();
    return {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    },
    { threshold: 0.3 },
  );
  observer.observe(node);
  return {
    destroy() {
      observer.disconnect();
    },
  };
}
