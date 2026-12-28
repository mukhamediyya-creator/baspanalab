import { useEffect, useSyncExternalStore } from "react"
import { ASTANA_FILTER_DEFAULTS, eligiblePrimaryOffers, filterAstanaProjects, isPortfolioProject, validateAstanaCatalog } from "@/core/astana-map-model.js"
import { createStore } from "@/lib/store"

export type Status = "building" | "completed" | "mixed" | "planned" | "unknown"
export type Offer = {
  id: string
  name: string | null
  status: Status
  availableUnits: number | null
  saleEvidence: { url: string; checkedAt: string }
  finishOptions?: string[]
  priceFrom: number | null
  priceUpdatedAt: string | null
  completionLabel: string | null
}
type SourceFact = {
  source: string
  url: string
  status?: string
  statusLabel?: string
  finish?: string
  housingClass?: string
  registryClass?: string
  developer?: string
}
type RawDevelopment = {
  id: string
  name: string
  developer: string
  coordinates: [number, number] | null
  address: string | null
  district: string | null
  housingClass: string
  registryClass: string | null
  status: Status
  statusLabel?: string
  completionLabel: string | null
  offers: Offer[]
  officialUrl: string | null
  primarySaleUrl: string | null
  sources: { name: string; url: string }[]
  sourceFacts?: SourceFact[]
  conflicts?: unknown[]
  catalogScope: "developer-primary" | "developer-portfolio"
  /** Set on unconfirmed developments, which were checked on their own date. */
  checkedAt?: string
  coordinatesApproximate?: boolean
}
/** A development with the figures every view needs, worked out once from its offers. */
export type Development = RawDevelopment & {
  /** No evidence of a current apartment sale: shown with its own mark, without price or offers. */
  unconfirmed: boolean
  price: number | null
  priceMax: number | null
  finishes: string[]
  /** Completion quarters as year * 10 + quarter, earliest first. */
  quarters: number[]
  updated: string[]
}
export type Catalog = { collectedAt: string; sources: { name: string; url: string; updatedAt?: string }[]; projects: Development[] }
export type Bounds = { south: number; north: number; west: number; east: number }

const ROMAN: Record<string, number> = { I: 1, II: 2, III: 3, IV: 4 }
export function quarterKey(label: string | null | undefined) {
  const match = label?.match(/(IV|III|II|I|[1-4])\s*кв\.?\s*(\d{4})/)
  return match ? Number(match[2]) * 10 + (ROMAN[match[1]] ?? Number(match[1])) : null
}
const unique = <T>(values: (T | null | undefined)[]) => [...new Set(values.filter((value) => value != null))] as T[]

function withFacts(project: RawDevelopment): Development {
  const offers = eligiblePrimaryOffers(project) as Offer[]
  const prices = offers.map((offer) => offer.priceFrom).filter((price): price is number => Number.isFinite(price) && (price as number) > 0)
  const labels = unique(offers.map((offer) => offer.completionLabel))
  return {
    ...project,
    unconfirmed: isPortfolioProject(project),
    offers,
    price: prices.length ? Math.min(...prices) : null,
    priceMax: prices.length ? Math.max(...prices) : null,
    finishes: unique(offers.flatMap((offer) => (offer.finishOptions?.length ? offer.finishOptions : ["unknown"]))),
    quarters: unique((labels.length ? labels : [project.completionLabel]).map(quarterKey)).sort((a, b) => a - b),
    updated: unique(offers.map((offer) => offer.priceUpdatedAt?.slice(0, 10))),
  }
}

const catalogStore = createStore<{ data: Catalog | null; status: "idle" | "loading" | "ready" | "failed" }>({ data: null, status: "idle" })
async function loadCatalog() {
  if (catalogStore.get().status === "loading") return
  catalogStore.set({ status: "loading" })
  try {
    const response = await fetch("/astana-projects.json")
    if (!response.ok) throw new Error("catalog")
    const data = validateAstanaCatalog(await response.json()) as Omit<Catalog, "projects"> & { projects: RawDevelopment[]; portfolio?: RawDevelopment[] }
    catalogStore.set({ data: { ...data, projects: [...data.projects, ...(data.portfolio ?? [])].map(withFacts) }, status: "ready" })
  } catch {
    catalogStore.set({ status: "failed" })
  }
}
export function useCatalog() {
  const { data, status } = catalogStore.use()
  useEffect(() => {
    if (catalogStore.get().status === "idle") void loadCatalog()
  }, [])
  return { data, failed: status === "failed", retry: loadCatalog }
}

export type MapFilters = {
  query: string
  developer: string
  status: string
  housingClass: string
  district: string
  maxPrice: number | null
  inView: boolean
  labels: boolean
}
export const filterProjects = filterAstanaProjects as (
  projects: Development[],
  filters: Partial<MapFilters>,
  bounds?: Bounds | null
) => Development[]
/** Filters, map position and comparison stay while the visitor moves between pages. */
export const filterStore = createStore<MapFilters>({ ...ASTANA_FILTER_DEFAULTS, maxPrice: null })
export const viewStore = createStore<{ center: [number, number] | null; zoom: number | null; selected: string | null }>({
  center: null,
  zoom: null,
  selected: null,
})
export const compareStore = createStore<{ ids: string[]; down: number; rate: number; years: number }>({
  ids: [],
  down: 20,
  rate: 15,
  years: 20,
})
export const COMPARE_LIMIT = 3

const desktopQuery = matchMedia("(min-width: 1024px)")
const subscribe = (listener: () => void) => {
  desktopQuery.addEventListener("change", listener)
  return () => desktopQuery.removeEventListener("change", listener)
}
/** From this width the list sits beside the map; below it the list slides over the map. */
export const desktopNow = () => desktopQuery.matches
export const useDesktop = () => useSyncExternalStore(subscribe, desktopNow)
