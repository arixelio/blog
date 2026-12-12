import assert from "node:assert/strict"
import test from "node:test"
import { initHeader } from "./header.js"

// A small event/DOM adapter lets the real header handlers run without a browser dependency.
function headerFixture() {
  const originalDocument = globalThis.document
  const document = new EventTarget()
  const element = () => {
    const node = new EventTarget()
    const classes = new Set()
    node.dataset = {}
    node.attributes = new Map()
    node.children = []
    node.hidden = false
    node.classList = {
      contains: (name) => classes.has(name),
      remove: (name) => classes.delete(name),
      toggle(name, force = !classes.has(name)) { force ? classes.add(name) : classes.delete(name); return force },
    }
    node.setAttribute = (name, value) => node.attributes.set(name, value)
    node.focus = () => { document.activeElement = node }
    node.replaceChildren = () => { node.children = [] }
    node.append = (child) => node.children.push(child)
    node.contains = (target) => node === target || node.children.includes(target)
    node.querySelector = () => node.children[0] ?? null
    node.querySelectorAll = () => node.children
    node.click = () => node.dispatchEvent(new Event("click"))
    return node
  }
  document.body = element()
  document.documentElement = { dataset: { theme: "light" } }
  document.createElement = element
  const elements = Object.fromEntries(["search", "search-toggle", "search-panel", "search-input", "search-clear", "search-hint", "search-results", "menu-toggle", "menu"].map((name) => [name, element()]))
  elements.menu.hidden = true
  elements["search-panel"].hidden = true
  elements["search-clear"].hidden = true
  elements["search-results"].hidden = true
  elements["search-input"].value = ""
  const header = element()
  header.dataset.posts = JSON.stringify([{ title: "Hello world", url: "/post/hello-world/", tags: [] }])
  header.querySelector = (selector) => elements[selector.slice(6, -1)]
  header.querySelectorAll = () => []
  globalThis.document = document
  initHeader(header)
  return { document, elements, cleanup: () => { globalThis.document = originalDocument } }
}

test("closing search with its button hides result links as well as the input", () => {
  const { elements, cleanup } = headerFixture()
  try {
    elements["search-toggle"].click()
    elements["search-input"].value = "hello"
    elements["search-input"].dispatchEvent(new Event("input"))
    assert.equal(elements["search-results"].hidden, false)
    assert.equal(elements["search-results"].children[0].textContent, "Hello world")
    elements["search-toggle"].click()
    assert.equal(elements["search-results"].hidden, true)
    assert.equal(elements["search-toggle"].attributes.get("aria-expanded"), "false")
  } finally { cleanup() }
})

test("Escape leaves focus unchanged when no header panel is open", () => {
  const { document, cleanup } = headerFixture()
  try {
    const readingLink = {}
    document.activeElement = readingLink
    const escape = new Event("keydown")
    Object.defineProperty(escape, "key", { value: "Escape" })
    document.dispatchEvent(escape)
    assert.equal(document.activeElement, readingLink)
  } finally { cleanup() }
})

test("clearing search removes stale results, restores guidance and keeps input focus", () => {
  const { document, elements, cleanup } = headerFixture()
  try {
    elements["search-toggle"].click()
    elements["search-input"].value = "hello"
    elements["search-input"].dispatchEvent(new Event("input"))
    assert.equal(elements["search-clear"].hidden, false)
    assert.equal(elements["search-hint"].hidden, true)
    elements["search-clear"].click()
    assert.equal(elements["search-input"].value, "")
    assert.equal(elements["search-results"].hidden, true)
    assert.equal(elements["search-results"].children.length, 0)
    assert.equal(elements["search-hint"].hidden, false)
    assert.equal(elements["search-clear"].hidden, true)
    assert.equal(document.activeElement, elements["search-input"])
    assert.equal(elements["search-panel"].hidden, false)
  } finally { cleanup() }
})

test("Escape hides the entire search panel and restores trigger focus", () => {
  const { document, elements, cleanup } = headerFixture()
  try {
    elements["search-toggle"].click()
    assert.equal(elements["search-panel"].hidden, false)
    const escape = new Event("keydown")
    Object.defineProperty(escape, "key", { value: "Escape" })
    document.dispatchEvent(escape)
    assert.equal(elements["search-panel"].hidden, true)
    assert.equal(document.activeElement, elements["search-toggle"])
  } finally { cleanup() }
})
