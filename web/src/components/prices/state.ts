import { legacy } from "@/core/i18n.js"
import type { PriceRow } from "@/lib/content"
import { createStore } from "@/lib/store"

export type PriceSort = "desc" | "asc" | "name"
export type Market = "new" | "resale"

/** What the visitor typed on the page stays while they move around the site. */
export const pricesStore = createStore<{ area: number; query: string; sort: PriceSort }>({ area: 60, query: "", sort: "desc" })

export const AREA_BOUNDS: [number, number] = [1, 10_000]
export const validArea = (area: number) => Number.isFinite(area) && area >= AREA_BOUNDS[0] && area <= AREA_BOUNDS[1]
export const priceOf = (row: PriceRow, market: Market) => (market === "new" ? row.new_price : row.resale_price)

const names = legacy as unknown as Record<string, string[] | undefined>
/** Finds a city by its Kazakh, Russian or English name, whatever language the site is in. */
export function matchesCity(city: string, query: string) {
  const text = query.trim().toLocaleLowerCase()
  return !text || [city, ...(names[city] ?? [])].some((name) => name.toLocaleLowerCase().includes(text))
}
