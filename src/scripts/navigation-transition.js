// Cross-document transition policy, registered before the first render.
window.addEventListener("pageswap", (event) => {
  if (!event.viewTransition) return
  const type = event.activation?.navigationType
  if (
    (type !== "push" && type !== "replace") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    // Skipping rejects ready with AbortError; this is an expected outcome.
    event.viewTransition.ready.catch(() => {})
    event.viewTransition.skipTransition()
  }
})
