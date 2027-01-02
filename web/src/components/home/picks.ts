import { useHub, type HubProject } from "@/components/hub/catalog"
import { mortgage } from "@/core/finance.js"
import { isPromoted, promotedFirst } from "@/core/hub.js"
import { mortgageStore, paymentStore, priceForPayment, usableTerms } from "@/lib/calc"
import { createStore } from "@/lib/store"

export const PICK_STEP = 8
export type Stage = "" | "completed" | "building"
export type Order = "cheap" | "dear" | "soon"
/** What the visitor looks for and how many rows of the list are open. An empty field means "any". */
export const pickStore = createStore<{ rooms: number; shown: number; district: string; stage: Stage; order: Order; unpriced: boolean }>({
  rooms: 1,
  shown: PICK_STEP,
  district: "",
  stage: "",
  order: "cheap",
  unpriced: false,
})

type Pick = { project: HubProject; price: number }
/** A finished home comes first, a home without a date last. */
const readiness = ({ status, quarters }: HubProject) => (status === "completed" ? 0 : (quarters.at(-1) ?? 99_999))
const ORDERS: Record<Order, (a: Pick, b: Pick) => number> = {
  cheap: (a, b) => a.price - b.price,
  dear: (a, b) => b.price - a.price,
  soon: (a, b) => readiness(a.project) - readiness(b.project) || a.price - b.price,
}

/** From a payment and a number of rooms to real developments. The first screen and the list below share it. */
export function usePicks() {
  const { data, failed, retry } = useHub()
  const { monthly } = paymentStore.use()
  const terms = usableTerms(mortgageStore.use())
  const { rooms, shown, district, stage, order } = pickStore.use()
  const budget = priceForPayment(monthly, terms)
  const withRooms = (data?.projects ?? []).flatMap((project) => {
    const unit = project.units.find(([count]) => count === rooms)
    return unit ? [{ project, price: unit[1] }] : []
  })
  // A home that is partly finished is offered both as finished and as being built.
  const wanted = withRooms.filter(
    ({ project }) =>
      (!district || project.district === district) && (!stage || project.status === stage || (project.status as string) === "mixed")
  )
  const fits = wanted.flatMap(({ project, price }) => (price && price <= budget ? [{ project, price }] : [])).sort(ORDERS[order])
  // GBG is always on top: the cheapest flat that fits, or its nearest price when none does.
  const own = withRooms.filter(({ project, price }) => isPromoted(project) && price).sort((a, b) => a.price! - b.price!)[0]
  const promoted = own?.project ?? data?.projects.find((project) => isPromoted(project) && project.price)
  const others = fits.map((row) => ({ ...row, developer: row.project.developer })).filter(({ project }) => project !== promoted)
  return {
    data,
    failed,
    retry,
    monthly,
    terms,
    rooms,
    shown,
    budget,
    fits,
    promoted,
    own,
    ownFits: !!own && own.price! <= budget,
    rest: promotedFirst(others) as Pick[],
    unpriced: wanted.filter(({ price }) => !price).map(({ project }) => project),
    districts: [...new Set((data?.projects ?? []).flatMap((project) => project.district ?? []))],
    paymentOf: (price: number) => Math.round(mortgage({ price, ...terms }).payment / 1000) * 1000,
  }
}
