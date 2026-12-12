import assert from "node:assert/strict"
import test from "node:test"

import {
  estimateReadingMinutes,
  formatPostSerial,
  getAdjacentPosts,
  getRelatedPosts,
  groupPostsByYear,
  searchPosts,
  selectFeatured,
  sortPosts,
  toPostSummary,
  validatePostSerials,
} from "./posts.js"

const post = (id, date, overrides = {}) => ({
  id,
  title: id,
  description: "",
  pubDate: new Date(date),
  tags: [],
  featured: false,
  readingMinutes: 1,
  url: `/post/${id}/`,
  ...overrides,
})

test("estimates Chinese reading time with a one-minute minimum", () => {
  assert.equal(estimateReadingMinutes(""), 1)
  assert.equal(estimateReadingMinutes("字".repeat(800)), 2)
})

test("uses an explicitly featured article then falls back to newest", () => {
  const older = post("older", "2024-01-01", { featured: true })
  const newest = post("newest", "2025-01-01")
  assert.equal(selectFeatured([newest, older]), older)
  assert.equal(selectFeatured([newest, { ...older, featured: false }]), newest)
})

test("searches title description and tags without case sensitivity", () => {
  const posts = [
    post("astro", "2025-01-01", { title: "Astro Guide" }),
    post("tools", "2024-01-01", { description: "Terminal workflow", tags: ["CLI"] }),
  ]
  assert.deepEqual(searchPosts(posts, "astro").map(({ id }) => id), ["astro"])
  assert.deepEqual(searchPosts(posts, "cli").map(({ id }) => id), ["tools"])
  assert.deepEqual(searchPosts(posts, "  "), [])
})

test("groups years and adjacent posts in newest-first order", () => {
  const newer = post("newer", "2025-03-01")
  const middle = post("middle", "2025-02-01")
  const older = post("older", "2024-01-01")
  assert.deepEqual([...groupPostsByYear([older, newer, middle]).keys()], [2025, 2024])
  assert.deepEqual(getAdjacentPosts([older, middle, newer], "middle"), {
    previous: older,
    next: newer,
  })
})

test("ranks related posts by shared tags then recency", () => {
  const current = post("current", "2025-01-01", { tags: ["astro", "css"] })
  const posts = [
    current,
    post("one", "2025-03-01", { tags: ["astro"] }),
    post("two", "2024-01-01", { tags: ["astro", "css"] }),
    post("none", "2026-01-01", { tags: ["other"] }),
  ]
  assert.deepEqual(getRelatedPosts(posts, current, 2).map(({ id }) => id), ["two", "one"])
})

test("formats fixed article numbers as padded hexadecimal without truncating larger values", () => {
  for (const [serial, label] of [[1, "0x0001"], [10, "0x000A"], [255, "0x00FF"], [65536, "0x10000"]]) {
    assert.equal(formatPostSerial(serial), label)
  }
})

test("rejects missing, fractional and unsafe article numbers", () => {
  for (const serial of [undefined, 0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "1"]) {
    assert.throws(() => formatPostSerial(serial), RangeError)
  }
})

test("keeps article numbers from metadata when new articles change display order", () => {
  const entries = [
    { id: "first", data: { title: "First", serial: 1, pubDate: new Date("2020-01-01") } },
    { id: "latest", data: { title: "Latest", serial: 26, pubDate: new Date("2026-01-01") } },
  ]
  const sorted = sortPosts(entries.map(toPostSummary))
  assert.deepEqual(sorted.map((item) => [item.id, formatPostSerial(item.serial)]), [
    ["latest", "0x001A"],
    ["first", "0x0001"],
  ])
})

test("rejects duplicate article numbers and reports both conflicting articles", () => {
  assert.doesNotThrow(() => validatePostSerials([{ id: "one", serial: 1 }, { id: "two", serial: 2 }]))
  assert.throws(() => validatePostSerials([{ id: "one", serial: 1 }, { id: "two", serial: 1 }]), /0x0001.*one.*two/)
})
