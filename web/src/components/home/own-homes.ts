import { loanOf, work } from "@/components/gbg/loan/programmes"
import { useHub } from "@/components/hub/catalog"
import { isPromoted } from "@/core/hub.js"

/** Payments to the nearest hundred, as the calculator shows them. */
const rounded = <T extends { first: number; second: number }>(loan: T): T => ({
  ...loan,
  first: Math.round(loan.first / 100) * 100,
  second: Math.round(loan.second / 100) * 100,
})

/** The GBG homes on sale in Astana with a published price, the least expensive first, and how the cheapest flat is paid for. */
export function useOwnHomes() {
  const { data, failed } = useHub()
  const homes = (data?.projects ?? [])
    .filter((project) => isPromoted(project) && project.units[0]?.[1])
    .sort((a, b) => a.units[0][1]! - b.units[0][1]!)
  const first = homes[0]
  const price = first?.units[0][1] ?? 0
  const { usual, rate, share } = loanOf("standard")
  return {
    projects: data?.projects ?? null,
    homes,
    failed,
    /** "Nauryz" on the usual terms: the same calculation as on the page of the development. */
    loan: first
      ? rounded({ home: first, price, rate, share, ...work({ price, own: price * share, years: usual, kind: "standard", city: "astana" }) })
      : null,
  }
}
