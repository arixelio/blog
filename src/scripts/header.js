import { searchPosts } from "../lib/posts.js"

export function filterSearchIndex(posts, query) {
  return searchPosts(posts, query).slice(0, 6)
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem("theme", theme)
}

export function initHeader(header) {
  if (header.dataset.ready) return
  header.dataset.ready = "true"
  const posts = JSON.parse(header.dataset.posts || "[]")
  const search = header.querySelector("[data-search]")
  const toggle = header.querySelector("[data-search-toggle]")
  const input = header.querySelector("[data-search-input]")
  const panel = header.querySelector("[data-search-panel]")
  const clear = header.querySelector("[data-search-clear]")
  const hint = header.querySelector("[data-search-hint]")
  const results = header.querySelector("[data-search-results]")
  const menuToggle = header.querySelector("[data-menu-toggle]")
  const menu = header.querySelector("[data-menu]")

  const closeSearch = () => {
    search.classList.remove("is-open")
    toggle.setAttribute("aria-expanded", "false")
    panel.hidden = true
    results.hidden = true
  }
  const closeMenu = () => {
    menu.hidden = true
    menuToggle.setAttribute("aria-expanded", "false")
  }
  toggle.addEventListener("click", () => {
    if (search.classList.contains("is-open")) { closeSearch(); return }
    closeMenu()
    search.classList.toggle("is-open", true)
    toggle.setAttribute("aria-expanded", "true")
    panel.hidden = false
    input.focus()
    input.dispatchEvent(new Event("input"))
  })
  input.addEventListener("input", () => {
    const matches = filterSearchIndex(posts, input.value)
    results.replaceChildren()
    clear.hidden = !input.value.length
    hint.hidden = Boolean(input.value.trim())
    if (!input.value.trim()) { results.hidden = true; return }
    if (!matches.length) {
      const empty = document.createElement("p")
      empty.className = "search-empty"
      empty.textContent = "没有匹配文章"
      results.append(empty)
    } else {
      for (const post of matches) {
        const link = document.createElement("a")
        link.href = post.url
        link.textContent = post.title
        results.append(link)
      }
    }
    results.hidden = false
  })
  clear.addEventListener("click", () => {
    input.value = ""
    input.dispatchEvent(new Event("input"))
    input.focus()
  })
  input.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown") return
    const first = results.querySelector("a")
    if (first) { event.preventDefault(); first.focus() }
  })
  results.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    const links = [...results.querySelectorAll("a")]
    const index = links.indexOf(document.activeElement)
    const nextIndex = event.key === "ArrowDown" ? Math.min(index + 1, links.length - 1) : Math.max(index - 1, 0)
    links[nextIndex]?.focus()
    event.preventDefault()
  })
  menuToggle.addEventListener("click", () => {
    const open = menu.hidden
    closeSearch()
    menu.hidden = !open
    menuToggle.setAttribute("aria-expanded", String(open))
  })
  document.addEventListener("click", (event) => {
    if (!search.contains(event.target)) closeSearch()
    if (!header.contains(event.target)) closeMenu()
  })
  header.querySelectorAll("[data-theme-toggle], [data-theme-toggle-mobile]").forEach((button) => button.addEventListener("click", () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")))
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return
    const searchOpen = search.classList.contains("is-open")
    const menuOpen = !menu.hidden
    closeSearch()
    closeMenu()
    if (searchOpen) toggle.focus()
    else if (menuOpen) menuToggle.focus()
  })
}
