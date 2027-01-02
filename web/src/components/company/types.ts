import type { createStore } from "@/lib/store"

export type RowId = "price" | "area" | "rooms" | "floors" | "completion"

/** One development as its card shows it: every text is already in the visitor's language. */
export type CompanyProject = {
  name: string
  source: string
  image: string
  built: boolean
  /** Set only where the company's sales are known: on sale now, or sold out. */
  sale?: "active" | "sold"
  /** Marketing labels the company has confirmed, already translated. */
  tags?: string[]
  /** The page about this development on our own site, where there is one. */
  page?: string
  /** Its flat that opens the comparison, for developments with published flat prices. */
  compare?: string
  /** One sentence about what is around it. */
  nearby?: string
  city: string
  cityName: string
  address: string
  status: string
  kind: string
  rows: { id: RowId; label: string; value: string }[]
  caveat: string | null
  offers: { label: string; id: string | null }[]
  programIds: string[]
}
export type CompanyProgram = { id: string; name: string; image?: string; source: string; facts: string[] }

export type CompanyFilters = { view: string; city: string; status: string; program: string; open: string }
/** Filters and the open offer stay while the visitor moves between pages. */
export type CompanyStore = ReturnType<typeof createStore<CompanyFilters>>
