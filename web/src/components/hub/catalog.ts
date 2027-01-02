import { useEffect } from "react"
import type { Status } from "@/components/map/catalog"
import { createStore } from "@/lib/store"

/** Rooms, lowest price, smallest and largest area. A figure nobody has published is null. */
export type Unit = [rooms: number, price: number | null, least: number | null, most: number | null]
/** A development of the Astana catalogue without its evidence trail: enough for cards and its own page. */
export type HubProject = {
  id: string
  slug: string
  name: string
  developer: string
  coordinates: [number, number] | null
  address: string | null
  district: string | null
  housingClass: string
  status: Status
  /** Completion quarters as year * 10 + quarter, earliest first. */
  quarters: number[]
  finishes: string[]
  price: number | null
  priceDay: string | null
  units: Unit[]
  site: string | null
  source: string | null
}
type Hub = { collectedAt: string; projects: HubProject[] }

const hubStore = createStore<{ data: Hub | null; status: "idle" | "loading" | "ready" | "failed" }>({ data: null, status: "idle" })
async function loadHub() {
  if (hubStore.get().status === "loading") return
  hubStore.set({ status: "loading" })
  try {
    const response = await fetch("/hub.json")
    if (!response.ok) throw new Error("hub")
    hubStore.set({ data: (await response.json()) as Hub, status: "ready" })
  } catch {
    hubStore.set({ status: "failed" })
  }
}
export function useHub() {
  const { data, status } = hubStore.use()
  useEffect(() => {
    if (hubStore.get().status === "idle") void loadHub()
  }, [])
  return { data, failed: status === "failed", retry: loadHub }
}
/** Names are written in three alphabets, so they are sorted by one rule everywhere. */
export const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "ru")
