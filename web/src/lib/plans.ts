import { MATCHER_DEFAULTS, validateMatcherProfile } from "@/core/matcher-engine.js"
import {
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
    return Array.isArray(saved) ? saved.filter(validPlan).slice(0, PLAN_LIMIT) : []
  } catch {
    return []
  }
}

const plans = createStore<{ list: Plan[] }>({ list: read() })
export const usePlans = () => plans.use().list

/** Returns false when the browser refuses to store data. */
export function writePlans(list: Plan[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    plans.set({ list })
    return true
  } catch {
    return false
  }
}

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
    rentStore.set(values as Rent)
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
