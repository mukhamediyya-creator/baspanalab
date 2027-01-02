import type { Status } from "@/components/map/catalog"
import { PIN_GLYPHS } from "@/components/map/pin"
import { isPromoted } from "@/core/hub.js"

/** The tiles and the pins of both maps: the big one and the small one on the page of a development. */
export const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
export const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'

/** Left half of a pin: a partly finished development shows both colours. */
const HALF = '<path class="map-pin-half" d="M17 2.7A14.3 14.3 0 0 0 2.7 17c0 8.9 9.2 16.3 13.5 22.1.2.3.5.4.8.4z"/>'

type PinProject = { name: string; developer: string; status: Status; unconfirmed?: boolean }

// Catalogue values only ever enter the page as text, never as HTML.
export function textNode(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
export function pinNode(project: PinProject) {
  const node = document.createElement("span")
  node.className = "map-pin"
  const mark: Status = project.unconfirmed ? "unknown" : project.status
  node.dataset.status = mark
  node.innerHTML = `<svg viewBox="0 0 34 42" aria-hidden="true"><path class="map-pin-body" d="M17 1.5A15.5 15.5 0 0 1 32.5 17c0 9.4-9.4 16.7-13.9 22.9a2 2 0 0 1-3.2 0C10.9 33.7 1.5 26.4 1.5 17A15.5 15.5 0 0 1 17 1.5z"/>${mark === "mixed" ? HALF : ""}<svg x="8.5" y="8.5" width="17" height="17" viewBox="0 0 24 24"><path class="map-pin-glyph" d="${PIN_GLYPHS[mark]}"/></svg></svg>`
  const label = document.createElement("span")
  label.className = "map-pin-label"
  const promoted = isPromoted(project)
  node.toggleAttribute("data-promoted", promoted)
  label.append(textNode("strong", project.name), textNode("span", promoted ? "GBG" : project.developer))
  node.append(label)
  return node
}
