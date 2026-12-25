import { useEffect } from "react"
import { createStore } from "@/lib/store"

export type PriceRow = { city: string; new_price: number; resale_price: number }
export type Project = {
  id: number
  city: string
  name: string
  developer: string
  address: string
  completion: string
  price: string
  details: string
  source: string
}
export type Listing = {
  id: number
  city: string
  price: number
  area: number
  rooms: number
  floor: number | null
  floors: number | null
  source: string
  captured_at: string
  market?: string
}
export type Content = {
  prices: PriceRow[]
  projects: Project[]
  listings: Listing[]
  pricesPeriod: string
  pricesVerification?: { source: string; published: string; checked: string }
}
export type Source = { title: string; url: string }
export type Program = {
  id: string
  bank: string
  name: Record<string, string>
  rate: { min: number; max: number; gesv: string }
  notes?: string[]
  sources: Source[]
}
export type Rules = { schemaVersion: number; version: string; verifiedAt: string; programs: Program[] }

type Remote<T> = { data: T | null; status: "idle" | "loading" | "ready" | "failed" }

function remote<T>(url: string, valid: (value: T) => boolean) {
  const store = createStore<Remote<T>>({ data: null, status: "idle" })
  const load = async () => {
    if (store.get().status === "loading") return
    store.set({ status: "loading" })
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(url)
      const data = (await response.json()) as T
      if (!valid(data)) throw new Error("unexpected format")
      store.set({ data, status: "ready" })
    } catch {
      store.set({ status: "failed" })
    }
  }
  return function useRemote() {
    const state = store.use()
    useEffect(() => {
      if (store.get().status === "idle") void load()
    }, [])
    return {
      data: state.data,
      loading: state.status === "idle" || state.status === "loading",
      failed: state.status === "failed",
      retry: load,
    }
  }
}

/** City prices, residential projects and listings from the database. */
export const useContent = remote<Content>(
  "/api/content",
  (value) => Array.isArray(value.prices) && Array.isArray(value.projects) && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.pricesPeriod)
)
/** Mortgage programmes and their conditions. */
export const useRules = remote<Rules>(
  "/mortgage-rules.json",
  (value) => value.schemaVersion === 1 && Array.isArray(value.programs) && value.programs.length > 0
)
