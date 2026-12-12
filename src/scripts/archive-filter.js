export function filterArchiveItems(items, selectedTag) {
  const needle = selectedTag.trim().toLocaleLowerCase()
  if (needle === "all") return items.map(({ id }) => id)
  return items
    .filter(({ tags }) => tags.some((tag) => tag.toLocaleLowerCase() === needle))
    .map(({ id }) => id)
}

export function initArchive(root) {
  const buttons = [...root.querySelectorAll("[data-tag-filter]")]
  const rows = [...root.querySelectorAll("[data-post-id]")]
  const empty = root.querySelector("[data-archive-empty]")
  buttons.forEach((button) => button.addEventListener("click", () => {
    const tag = button.dataset.tagFilter
    const visibleIds = new Set(filterArchiveItems(rows.map((row) => ({ id: row.dataset.postId, tags: JSON.parse(row.dataset.tags || "[]") })), tag))
    rows.forEach((row) => { row.hidden = !visibleIds.has(row.dataset.postId) })
    root.querySelectorAll("[data-year-group]").forEach((group) => { group.hidden = !group.querySelector("[data-post-id]:not([hidden])") })
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)))
    empty.hidden = visibleIds.size > 0
  }))
}
