/**
 * Svelte action: calls `callback` once, the first time the top of the node reaches the upper 60% of the
 * viewport. 30% visible fired too early: on phones, and on arriving at an anchor, a demo started while the
 * reader was still reading the text above it.
 * A ratio threshold can't be used: some demos are taller than a phone screen and never reach it.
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
    { rootMargin: '0px 0px -40% 0px', threshold: 0 },
  );
  observer.observe(node);
  return {
    destroy() {
      observer.disconnect();
    },
  };
}
