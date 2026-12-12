export function formatPostSerial(serial) {
  if (!Number.isSafeInteger(serial) || serial < 1) {
    throw new RangeError("文章序号必须是正的安全整数")
  }
  return `0x${serial.toString(16).toUpperCase().padStart(4, "0")}`
}

export function validatePostSerials(posts) {
  const seen = new Map()
  for (const post of posts) {
    const label = formatPostSerial(post.serial)
    if (seen.has(post.serial)) {
      throw new Error(`文章编号 ${label} 重复：${seen.get(post.serial)} 与 ${post.id}`)
    }
    seen.set(post.serial, post.id)
  }
}

export function estimateReadingMinutes(text) {
  const visibleCharacters = String(text ?? "").replace(/\s+/g, "").length
  return Math.max(1, Math.ceil(visibleCharacters / 400))
}

export function sortPosts(posts) {
  return [...posts].sort((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf())
}

export function selectFeatured(posts) {
  const sorted = sortPosts(posts)
  return sorted.find((post) => post.featured) ?? sorted[0]
}

export function searchPosts(posts, query) {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return []

  return posts.filter((post) =>
    [post.title, post.description, ...(post.tags ?? [])]
      .filter(Boolean)
      .some((value) => value.toLocaleLowerCase().includes(needle)),
  )
}

export function groupPostsByYear(posts) {
  const groups = new Map()
  for (const post of sortPosts(posts)) {
    const year = post.pubDate.getFullYear()
    groups.set(year, [...(groups.get(year) ?? []), post])
  }
  return groups
}

export function getAdjacentPosts(posts, id) {
  const sorted = sortPosts(posts)
  const index = sorted.findIndex((post) => post.id === id)
  if (index < 0) return { previous: undefined, next: undefined }
  return { previous: sorted[index + 1], next: sorted[index - 1] }
}

export function getRelatedPosts(posts, current, limit = 3) {
  const currentTags = new Set(current.tags ?? [])
  return posts
    .filter((post) => post.id !== current.id)
    .map((post) => ({
      post,
      score: (post.tags ?? []).filter((tag) => currentTags.has(tag)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.post.pubDate.valueOf() - a.post.pubDate.valueOf())
    .slice(0, limit)
    .map(({ post }) => post)
}

export function toPostSummary(entry) {
  return {
    id: entry.id,
    serial: entry.data.serial,
    title: entry.data.title,
    description: entry.data.description,
    pubDate: entry.data.pubDate,
    tags: entry.data.tags ?? [],
    featured: entry.data.featured ?? false,
    readingMinutes: estimateReadingMinutes(entry.body ?? entry.data.description ?? entry.data.title),
    url: `/post/${entry.id}/`,
  }
}
