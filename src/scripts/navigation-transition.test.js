import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import { runInNewContext } from "node:vm"

const source = readFileSync(new URL("./navigation-transition.js", import.meta.url), "utf8")

function transitionFixture() {
  const window = new EventTarget()
  let reducedMotion = false
  window.matchMedia = (query) => ({ matches: query === "(prefers-reduced-motion: reduce)" && reducedMotion })
  runInNewContext(source, { window })
  return {
    setReducedMotion(value) { reducedMotion = value },
    navigate(navigationType, hasTransition = true) {
      let skipped = false
      let rejectReady
      const ready = new Promise((_, reject) => { rejectReady = reject })
      const event = new Event("pageswap")
      Object.defineProperties(event, {
        activation: { value: navigationType ? { navigationType } : null },
        viewTransition: { value: hasTransition ? {
          ready,
          skipTransition() {
            skipped = true
            rejectReady(new DOMException("Transition was skipped", "AbortError"))
          },
        } : null },
      })
      window.dispatchEvent(event)
      return skipped
    },
  }
}

test("keeps transitions for ordinary navigation but skips refresh, history and unknown navigation", () => {
  const fixture = transitionFixture()
  for (const [navigationType, wantSkipped] of [
    ["push", false],
    ["replace", false],
    ["reload", true],
    ["traverse", true],
    [undefined, true],
  ]) {
    assert.equal(fixture.navigate(navigationType), wantSkipped, String(navigationType))
  }
})

test("honors the current reduced-motion preference on each navigation", () => {
  const fixture = transitionFixture()
  assert.equal(fixture.navigate("push"), false)
  fixture.setReducedMotion(true)
  assert.equal(fixture.navigate("push"), true)
  fixture.setReducedMotion(false)
  assert.equal(fixture.navigate("push"), false)
})

test("leaves navigation without a native transition alone", () => {
  const fixture = transitionFixture()
  assert.equal(fixture.navigate(undefined, false), false)
})

test("skipping a native transition handles its readiness rejection", async () => {
  const fixture = transitionFixture()
  assert.equal(fixture.navigate("traverse"), true)
  await new Promise(setImmediate)
})
