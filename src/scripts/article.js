export function isLongArticle(headings) {
  return headings.filter(({ depth }) => depth === 2 || depth === 3).length >= 4
}

export function getCodeLanguage(className) {
  const match = className?.match(/(?:^|\s)language-([\w#+.-]+)/)
  return match?.[1] ?? null
}

export function initArticle(root = document) {
  root.querySelectorAll("pre").forEach((pre) => {
    if (pre.querySelector("[data-copy-code]")) return
    const code = pre.querySelector("code")
    if (!code) return
    const language = getCodeLanguage(code.className)
    if (language) pre.dataset.language = language
    const button = document.createElement("button")
    button.type = "button"
    button.dataset.copyCode = ""
    button.className = "copy-code"
    button.textContent = "复制"
    button.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(code.textContent || ""); button.textContent = "已复制" }
      catch { button.textContent = "复制失败" }
      setTimeout(() => { button.textContent = "复制" }, 1600)
    })
    pre.append(button)
  })
  const tocLinks = [...root.querySelectorAll('.toc a[href^="#"]')]
  const headingById = new Map([...root.querySelectorAll("h2[id], h3[id]")].map((heading) => [heading.id, heading]))
  const headings = [...new Set(tocLinks.map((link) => headingById.get(link.getAttribute("href").slice(1))).filter(Boolean))]
  if (headings.length && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.find((entry) => entry.isIntersecting)
      if (!visible) return
      tocLinks.forEach((link) => {
        if (link.getAttribute("href") === `#${visible.target.id}`) link.setAttribute("aria-current", "true")
        else link.removeAttribute("aria-current")
      })
    }, { rootMargin: "-96px 0px -50px 0px" })
    headings.forEach((heading) => observer.observe(heading))
  }
}
