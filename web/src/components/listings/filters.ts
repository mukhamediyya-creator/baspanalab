import type { Listing, Project } from "@/lib/content"
import { createStore } from "@/lib/store"

export type HousingType = "new" | "resale"
export type ListingSort = "priceAsc" | "priceDesc" | "areaDesc" | "recent"
export type Filters = { city: string; rooms: string; maxPrice: number | null; sort: ListingSort }

const EMPTY: Filters = { city: "", rooms: "", maxPrice: null, sort: "priceAsc" }
export const MAX_PRICE = 1e11
export const ASTANA = "Астана"

/** Filters stay while the visitor opens a calculator and comes back. */
export const filterStore = createStore<Filters>(EMPTY)
export const clearFilters = () => filterStore.set({ city: "", rooms: "", maxPrice: null })

export const validMax = (max: number | null) => max === null || (Number.isFinite(max) && max >= 1 && max <= MAX_PRICE)

const PROJECT_CITIES: Record<string, string | undefined> = { almaty: "Алматы", astana: ASTANA, kyzylorda: "Қызылорда" }
export const projectCity = (project: Project) => PROJECT_CITIES[project.city] ?? project.city

const UNKNOWN = "Нақтылау қажет"
/** Developments outside Astana worth showing: one without a price and without a date tells a visitor nothing.
 *  Astana has its own full catalogue (hub.json), so its few records here would only contradict it. */
export const isUseful = (project: Project) =>
  projectCity(project) !== ASTANA && (project.price !== UNKNOWN || project.completion !== UNKNOWN)
/** GBG in Almaty: from the project passport, 2.1.2027; prices are not published yet. */
export const MURAGER: Project = {
  id: 0,
  city: "almaty",
  name: "MURAGER",
  developer: "GBG",
  address: "Алатау ауданы, Саин көшесінің батысы, Мөңке би көшесінің солтүстігі",
  completion: "2027 ж. IV тоқсан",
  price: UNKNOWN,
  details: "",
  source: "/gbg/murager",
}

/** Records of the catalogue whose developer is unknown or not a company: no logo and no initials for them. */
export const isCompany = (developer: string) => !/^(Компанияны|Altyn)/.test(developer)

export function filterListings(listings: Listing[], { city, rooms, maxPrice, sort }: Filters) {
  const limit = maxPrice !== null && validMax(maxPrice) ? maxPrice : Infinity
  return listings
    .filter(
      (row) =>
        (!city || row.city === city) && (!rooms || (rooms === "5" ? row.rooms >= 5 : row.rooms === Number(rooms))) && row.price <= limit
    )
    .sort((a, b) =>
      sort === "priceDesc"
        ? b.price - a.price
        : sort === "areaDesc"
          ? b.area - a.area
          : sort === "recent"
            ? b.captured_at.localeCompare(a.captured_at)
            : a.price - b.price
    )
}
