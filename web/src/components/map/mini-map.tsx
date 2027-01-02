import "leaflet/dist/leaflet.css"
import "@/components/map/map.css"
import * as L from "leaflet"
import { useEffect, useRef } from "react"
import type { HubProject } from "@/components/hub/catalog"
import { ATTRIBUTION, pinNode, TILES } from "@/components/map/pins"
import { useI18n } from "@/lib/i18n"

/** Where the development stands. Its own pin is named; the GBG homes are shown when they are near enough to be on the map. */
export default function MiniMap({ project, others }: { project: HubProject; others: HubProject[] }) {
  const { tr } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!box.current || !project.coordinates) return
    // One finger scrolls the page, and the wheel does too: this map is for looking, the big one is for searching.
    const map = L.map(box.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomControl: false, minZoom: 10, maxZoom: 18 })
    map.attributionControl.setPrefix(false)
    L.control.zoom({ position: "bottomright" }).addTo(map)
    L.tileLayer(TILES, { maxZoom: 19, detectRetina: true, attribution: ATTRIBUTION }).addTo(map)
    map.setView(project.coordinates, 15)
    for (const item of [...others, project]) {
      if (!item.coordinates) continue
      const own = item === project
      const node = pinNode(item)
      if (own) node.dataset.active = ""
      L.marker(item.coordinates, {
        icon: L.divIcon({ className: "map-pin-box", html: node, iconSize: [34, 42], iconAnchor: [17, 42] }),
        interactive: false,
        keyboard: false,
        zIndexOffset: own ? 1000 : 0,
      }).addTo(map)
    }
    return () => {
      map.remove()
    }
  }, [project, others])
  return (
    <div
      ref={box}
      className="map-mini isolate h-80 w-full overflow-hidden rounded-xl ring-1 ring-border lg:h-full lg:min-h-96"
      role="region"
      aria-label={tr(`${project.name} картада`, `${project.name} на карте`, `${project.name} on the map`)}
    />
  )
}
