import * as L from "leaflet"
import { MarkerClusterGroup } from "leaflet.markercluster"
import type { Bounds, Development, Status } from "@/components/map/catalog"
import { PIN_GLYPHS } from "@/components/map/pin"
import { hasMapPoint } from "@/core/astana-map-model.js"

const ASTANA: L.LatLngTuple = [51.13, 71.43]
/** From this zoom every development has its own pin. */
const SINGLE_PINS = 16
const LABELS_FROM = 15
const TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'

/** Left half of a pin: a partly finished development shows both colours. */
const HALF = '<path class="map-pin-half" d="M17 2.7A14.3 14.3 0 0 0 2.7 17c0 8.9 9.2 16.3 13.5 22.1.2.3.5.4.8.4z"/>'

type Options = {
  center: [number, number] | null
  zoom: number | null
  onMove: (view: { center: [number, number]; zoom: number; bounds: Bounds }) => void
  onPopup: (id: string | null) => void
  onTiles: (working: boolean) => void
}
type Pin = { marker: L.Marker; node: HTMLElement }

// Catalogue values only ever enter the page as text, never as HTML.
function textNode(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
function pinNode(project: Development) {
  const node = document.createElement("span")
  node.className = "map-pin"
  const mark: Status = project.unconfirmed ? "unknown" : project.status
  node.dataset.status = mark
  node.innerHTML = `<svg viewBox="0 0 34 42" aria-hidden="true"><path class="map-pin-body" d="M17 1.5A15.5 15.5 0 0 1 32.5 17c0 9.4-9.4 16.7-13.9 22.9a2 2 0 0 1-3.2 0C10.9 33.7 1.5 26.4 1.5 17A15.5 15.5 0 0 1 17 1.5z"/>${mark === "mixed" ? HALF : ""}<svg x="8.5" y="8.5" width="17" height="17" viewBox="0 0 24 24"><path class="map-pin-glyph" d="${PIN_GLYPHS[mark]}"/></svg></svg>`
  const label = document.createElement("span")
  label.className = "map-pin-label"
  label.append(textNode("strong", project.name), textNode("span", project.developer))
  node.append(label)
  return node
}

/** Everything that touches Leaflet. React only calls these methods and listens to the callbacks. */
export function createEngine(container: HTMLElement, options: Options) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  const cityZoom = () => (container.clientWidth < 640 ? 11 : 12)
  const pins = new Map<string, Pin>()
  const statuses = new WeakMap<L.Marker, Status>()
  let clusterLabel = (count: number) => String(count)
  let labels = true
  let active: string | null = null
  let arrival: (() => void) | null = null
  let failedTiles = 0

  const map = L.map(container, {
    minZoom: 10,
    maxZoom: 18,
    zoomControl: false,
    wheelPxPerZoomLevel: 90,
    zoomAnimation: !calm,
    fadeAnimation: !calm,
    markerZoomAnimation: !calm,
  })
  map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener noreferrer">Leaflet</a>')
  map.setView(options.center ?? ASTANA, options.zoom ?? cityZoom())
  L.tileLayer(TILES, { maxZoom: 19, detectRetina: true, keepBuffer: 4, updateWhenZooming: false, attribution: ATTRIBUTION })
    .on("tileerror", () => {
      if (++failedTiles === 3) options.onTiles(false)
    })
    .on("tileload", () => {
      if (failedTiles >= 3) options.onTiles(true)
      failedTiles = 0
    })
    .addTo(map)

  const cluster = new MarkerClusterGroup({
    maxClusterRadius: 60,
    disableClusteringAtZoom: SINGLE_PINS,
    showCoverageOnHover: false,
    animate: !calm,
    clusterLabel: (group) => clusterLabel(group.getChildCount()),
    iconCreateFunction(group) {
      const members = group.getAllChildMarkers() as L.Marker[]
      const share = (status: Status) => (members.filter((marker) => statuses.get(marker) === status).length / members.length) * 100
      // The ring shows how much of the group is finished and how much is being built.
      const completed = share("completed") + share("mixed") / 2
      const planned = completed + share("planned")
      const unknown = 100 - share("unknown")
      const node = document.createElement("span")
      node.className = "map-cluster"
      node.style.background = `conic-gradient(var(--pin-completed) 0 ${completed}%, var(--pin-planned) 0 ${planned}%, var(--pin-building) 0 ${unknown}%, var(--pin-unknown) 0)`
      node.append(textNode("span", String(members.length)))
      const size = members.length < 10 ? 44 : members.length < 40 ? 52 : 60
      return L.divIcon({ className: "map-cluster-box", html: node, iconSize: [size, size] })
    },
  })
  // The plugin is typed for Leaflet 2 and does not know it is a Leaflet 1 layer.
  map.addLayer(cluster as unknown as L.Layer)

  const popupNode = document.createElement("div")
  const popup = L.popup({
    className: "map-popup",
    minWidth: 284,
    maxWidth: 284,
    offset: [0, -34],
    autoPanPaddingTopLeft: [16, 72],
    autoPanPaddingBottomRight: [16, 40],
    closeButton: false,
  }).setContent(popupNode)
  map.on("popupclose", () => options.onPopup(null))
  function openPopup(id: string) {
    const pin = pins.get(id)
    if (!pin) return
    popup.setLatLng(pin.marker.getLatLng()).openOn(map)
    options.onPopup(id)
  }

  const showLabels = () => container.classList.toggle("map-labels", labels && map.getZoom() >= LABELS_FROM)
  const report = () => {
    const center = map.getCenter()
    const area = map.getBounds()
    options.onMove({
      center: [center.lat, center.lng],
      zoom: map.getZoom(),
      bounds: { south: area.getSouth(), north: area.getNorth(), west: area.getWest(), east: area.getEast() },
    })
  }
  map.on("zoomend", showLabels)
  map.on("moveend", report)
  showLabels()
  report()
  const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }))
  observer.observe(container)

  function markActive(id: string | null, on: boolean) {
    const pin = id ? pins.get(id) : undefined
    if (!pin) return
    pin.node.toggleAttribute("data-active", on)
    pin.marker.setZIndexOffset(on ? 1000 : 0)
  }

  return {
    popupNode,
    updatePopup: () => popup.update(),
    closePopup: () => map.closePopup(popup),
    focusPin: (id: string) => pins.get(id)?.marker.getElement()?.focus({ preventScroll: true }),
    setProjects(projects: Development[], text: { pin: (project: Development) => string; cluster: (count: number) => string }) {
      cluster.clearLayers()
      pins.clear()
      clusterLabel = text.cluster
      for (const project of projects) {
        if (!hasMapPoint(project)) continue
        const node = pinNode(project)
        const marker = L.marker(project.coordinates as L.LatLngTuple, {
          icon: L.divIcon({ className: "map-pin-box", html: node, iconSize: [34, 42], iconAnchor: [17, 41] }),
          riseOnHover: true,
        })
        marker.on("add", () => marker.getElement()?.setAttribute("aria-label", text.pin(project)))
        marker.on("click", () => openPopup(project.id))
        marker.on("keypress", (event) => {
          const { key } = (event as unknown as L.LeafletKeyboardEvent).originalEvent
          if (key === "Enter" || key === " ") openPopup(project.id)
        })
        statuses.set(marker, project.unconfirmed ? "unknown" : project.status)
        pins.set(project.id, { marker, node })
      }
      markActive(active, true)
    },
    setVisible(ids: string[]) {
      cluster.clearLayers()
      cluster.addLayers(ids.flatMap((id) => pins.get(id)?.marker ?? []))
    },
    setActive(id: string | null) {
      markActive(active, false)
      active = id
      markActive(active, true)
    },
    setLabels(next: boolean) {
      labels = next
      showLabels()
    },
    /** Flies to a development close enough for its own pin, then opens its card if asked. */
    show(id: string, withCard: boolean) {
      const pin = pins.get(id)
      if (!pin) return
      if (arrival) map.off("moveend", arrival)
      map.closePopup(popup)
      arrival = () => {
        arrival = null
        if (withCard) openPopup(id)
      }
      map.once("moveend", arrival)
      const target = pin.marker.getLatLng()
      const zoom = Math.max(map.getZoom(), SINGLE_PINS)
      if (calm) map.setView(target, zoom, { animate: false })
      else map.flyTo(target, zoom, { duration: 0.8 })
    },
    fit(ids: string[]) {
      const points = ids.flatMap((id) => pins.get(id)?.marker.getLatLng() ?? [])
      if (points.length) map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: SINGLE_PINS, animate: !calm })
    },
    city: () => map.setView(ASTANA, cityZoom(), { animate: !calm }),
    zoomIn: () => map.zoomIn(),
    zoomOut: () => map.zoomOut(),
    destroy() {
      observer.disconnect()
      map.off()
      map.remove()
    },
  }
}
export type Engine = ReturnType<typeof createEngine>
