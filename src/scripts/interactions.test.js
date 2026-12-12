import assert from "node:assert/strict"
import test from "node:test"

import { filterArchiveItems } from "./archive-filter.js"
import { getCodeLanguage, isLongArticle } from "./article.js"
import { filterSearchIndex } from "./header.js"

test("limits inline search results and ignores blank queries", () => {
  const posts = Array.from({ length: 8 }, (_, index) => ({
    id: String(index),
    title: `Astro ${index}`,
    description: "",
    tags: [],
  }))
  assert.equal(filterSearchIndex(posts, "astro").length, 6)
  assert.deepEqual(filterSearchIndex(posts, " "), [])
})

test("filters archive rows by normalized exact tag", () => {
  const items = [
    { id: "one", tags: ["Astro", "CSS"] },
    { id: "two", tags: ["JavaScript"] },
  ]
  assert.deepEqual(filterArchiveItems(items, "all"), ["one", "two"])
  assert.deepEqual(filterArchiveItems(items, "astro"), ["one"])
  assert.deepEqual(filterArchiveItems(items, "unknown"), [])
})

test("shows a table of contents only for long articles", () => {
  assert.equal(isLongArticle([]), false)
  assert.equal(isLongArticle([{ depth: 2 }, { depth: 2 }, { depth: 3 }, { depth: 2 }]), true)
})

test("extracts known code language classes", () => {
  assert.equal(getCodeLanguage("astro-code language-typescript"), "typescript")
  assert.equal(getCodeLanguage(undefined), null)
})

test("marks numbered Chinese article headings as current without parsing IDs as CSS", async () => {
  const { initArticle } = await import("./article.js")
  const originalWindow = globalThis.window
  const originalObserver = globalThis.IntersectionObserver
  let notify
  const heading = { id: "1-安装" }
  const attributes = new Map()
  const link = {
    hash: `#${encodeURIComponent(heading.id)}`,
    getAttribute: () => `#${heading.id}`,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: (name) => attributes.delete(name),
    toggleAttribute: (name, enabled) => enabled ? attributes.set(name, "") : attributes.delete(name),
  }
  globalThis.IntersectionObserver = class {
    constructor(callback) { notify = callback }
    observe() {}
  }
  globalThis.window = { IntersectionObserver: globalThis.IntersectionObserver }
  try {
    initArticle({
      querySelectorAll: (selector) => selector === "pre" ? [] : selector.includes("h2") ? [heading] : [link],
      querySelector: () => { throw new SyntaxError("An unescaped numbered ID is not a valid CSS selector") },
    })
    notify([{ isIntersecting: true, target: heading }])
    assert.equal(attributes.get("aria-current"), "true")
  } finally {
    globalThis.window = originalWindow
    globalThis.IntersectionObserver = originalObserver
  }
})
