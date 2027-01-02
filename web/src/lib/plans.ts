import { MATCHER_DEFAULTS, validateMatcherProfile } from "@/core/matcher-engine.js"
import { changeOwner, emptySync, queueChanges, settle } from "@/core/plan-sync.js"
import {
  RENT_DEFAULTS,
  adoptBudget,
  matcherStore,
  mortgageStore,
  rentMortgageStore,
  rentStore,
  savingsStore,
  validInputs,
  type MatcherProfile,
  type Mortgage,
  type Rent,
  type Savings,
} from "@/lib/calc"
import { createStore } from "@/lib/store"

export type PlanPage = "mortgage" | "budget" | "rent" | "savings" | "matcher"
export type Plan = {
  id: string
  name: string
  page: PlanPage
  date: string
  values: Record<string, unknown>
  mortgage?: Mortgage
  rulesVersion?: string
}
export const PLAN_PATHS: Record<PlanPage, string> = {
  mortgage: "/budget",
  budget: "/budget",
  rent: "/rent",
  savings: "/savings",
  matcher: "/matcher",
}
export const PLAN_LIMIT = 30
const KEY = "baspanaPlansV1"
const SYNC_KEY = "baspanaPlansSyncV1"
/** A joined list may hold more than PLAN_LIMIT, so nothing is dropped when an account takes in local plans. */
const HOLD_LIMIT = PLAN_LIMIT * 2
type Sync = { owner: string | null; add: string[]; remove: string[] }

function validValues(page: PlanPage, values: unknown, loan: unknown) {
  if (page === "matcher") return !!values && validateMatcherProfile(values).length === 0
  return validInputs(page, values as object) && (page !== "rent" || validInputs("mortgage", loan as object))
}
export function validPlan(value: unknown): value is Plan {
  const plan = value as Plan | null
  return (
    !!plan &&
    typeof plan.page === "string" &&
    Object.hasOwn(PLAN_PATHS, plan.page) &&
    typeof plan.name === "string" &&
    plan.name.length > 0 &&
    plan.name.length <= 80 &&
    typeof plan.id === "string" &&
    plan.id.length <= 100 &&
    typeof plan.date === "string" &&
    !Number.isNaN(Date.parse(plan.date)) &&
    validValues(plan.page, plan.values, plan.mortgage)
  )
}
function read(): Plan[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(saved) ? saved.filter(validPlan).slice(0, HOLD_LIMIT) : []
  } catch {
    return []
  }
}

function readSync(): Sync {
  try {
    const saved = JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null") as Sync | null
    return saved && typeof saved.owner === "string" && Array.isArray(saved.add) && Array.isArray(saved.remove) ? saved : emptySync()
  } catch {
    return emptySync()
  }
}

const plans = createStore<{ list: Plan[]; sync: Sync }>({ list: read(), sync: readSync() })
export const usePlans = () => plans.use().list
/** Whose account the list is kept in, and whether the latest changes have reached it. */
export function usePlanSync() {
  const { sync } = plans.use()
  return { owner: sync.owner, waiting: sync.add.length + sync.remove.length > 0 }
}

function keep(list: Plan[], sync: Sync) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    localStorage.setItem(SYNC_KEY, JSON.stringify(sync))
    plans.set({ list, sync })
    return true
  } catch {
    return false
  }
}

/** Returns false when the browser refuses to store data. */
export function writePlans(list: Plan[]) {
  const { sync, list: before } = plans.get()
  if (!keep(list, queueChanges(sync, before, list))) return false
  void syncPlans()
  return true
}

async function exchange() {
  const { sync, list } = plans.get()
  if (!sync.owner) return
  try {
    const response = await fetch("/api/account/plans", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ owner: sync.owner, add: list.filter((plan) => sync.add.includes(plan.id)), remove: sync.remove }),
    })
    if (!response.ok) return
    const data = (await response.json()) as { plans?: unknown }
    // Signed out or switched while waiting: the answer belongs to nobody on screen.
    const now = plans.get()
    if (!Array.isArray(data.plans) || now.sync.owner !== sync.owner) return
    const next = settle(now.sync, now.list, sync.remove, data.plans.filter(validPlan))
    keep(next.list as Plan[], next.sync)
  } catch {
    // Offline: the changes stay queued and go with the next exchange.
  }
}

// One request at a time, so an older answer never overwrites a newer one.
let queue = Promise.resolve()
export function syncPlans() {
  queue = queue.then(exchange)
  return queue
}

/** Called whenever the browser learns who is signed in, or that nobody is. */
export function setPlanOwner(owner: string | null) {
  const { sync, list } = plans.get()
  if (sync.owner === owner) return
  const next = changeOwner(sync, list, owner)
  keep(next.list as Plan[], next.sync)
  void syncPlans()
}

// Another tab saved, signed in or signed out.
window.addEventListener("storage", (event) => {
  if (event.key === KEY || event.key === SYNC_KEY) plans.set({ list: read(), sync: readSync() })
})

/** What the page currently shows, or null while an input is unfinished. */
export function currentValues(page: PlanPage): Pick<Plan, "values" | "mortgage"> | null {
  const loan = rentMortgageStore.get()
  const values =
    page === "rent"
      ? rentStore.get()
      : page === "savings"
        ? savingsStore.get()
        : page === "matcher"
          ? matcherStore.get().profile
          : mortgageStore.get()
  if (!validValues(page, values, loan)) return null
  return { values: { ...values }, ...(page === "rent" ? { mortgage: { ...loan } } : {}) }
}

export function savePlan(name: string, page: PlanPage, rulesVersion?: string): "saved" | "invalid" | "limit" | "blocked" {
  const current = currentValues(page)
  if (!current) return "invalid"
  if (plans.get().list.length >= PLAN_LIMIT) return "limit"
  const plan: Plan = {
    id: crypto.randomUUID(),
    name,
    page,
    date: new Date().toISOString(),
    ...current,
    ...(rulesVersion ? { rulesVersion } : {}),
  }
  return writePlans([plan, ...plans.get().list]) ? "saved" : "blocked"
}

/** Load a plan into its calculator and return the page to open. */
export function openPlan(plan: Pick<Plan, "page" | "values" | "mortgage">) {
  const values = plan.values as never
  if (plan.page === "mortgage") mortgageStore.set({ builtYear: null, bankId: "manual", ...(values as Partial<Mortgage>) })
  if (plan.page === "budget") adoptBudget(values)
  if (plan.page === "rent") {
    rentStore.set({ ...RENT_DEFAULTS, ...(values as Partial<Rent>) })
    if (plan.mortgage) rentMortgageStore.set(plan.mortgage)
  }
  if (plan.page === "savings") savingsStore.set({ bankId: "manual", ...(values as Partial<Savings>) })
  if (plan.page === "matcher")
    matcherStore.set({ profile: { ...MATCHER_DEFAULTS, ...(values as object) } as MatcherProfile, evaluated: true })
  return PLAN_PATHS[plan.page]
}

/** The plan travels after #, which browsers never send to the server. */
export function shareLink(page: PlanPage, lang: string) {
  const current = currentValues(page)
  if (!current) return null
  const url = new URL(PLAN_PATHS[page], location.origin)
  url.hash = new URLSearchParams({ plan: JSON.stringify({ page, ...current }), lang }).toString()
  return url.href
}
export function readSharedPlan(hash: string): { path: string; lang: string | null } | "invalid" | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""))
  const raw = params.get("plan")
  if (!raw) return null
  try {
    if (raw.length > 4000) return "invalid"
    const plan = JSON.parse(raw) as Plan
    if (!Object.hasOwn(PLAN_PATHS, plan.page) || plan.page === "matcher" || !validValues(plan.page, plan.values, plan.mortgage))
      return "invalid"
    return { path: openPlan(plan), lang: params.get("lang") }
  } catch {
    return "invalid"
  }
}
