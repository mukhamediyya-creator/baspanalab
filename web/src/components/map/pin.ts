import type { Status } from "@/components/map/catalog"

/** Shape inside a pin (24 x 24 strokes), so a status never depends on colour alone. Used on the map and in the legend. */
export const PIN_GLYPHS: Record<Status, string> = {
  building:
    "M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5 M14 6a6 6 0 0 1 6 6v3 M4 15v-3a6 6 0 0 1 6-6 M3 15h18a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z",
  completed: "M20 6 9 17l-5-5",
  mixed: "M12 3 3 8l9 5 9-5-9-5z M3 14l9 5 9-5",
  planned: "M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  unknown: "M12 7v6 M12 17v.01",
}
