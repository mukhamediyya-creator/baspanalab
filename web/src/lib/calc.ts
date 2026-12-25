import { DELTA_DEFAULTS } from "@/core/delta-w.js"
import { linkLoan } from "@/core/finance.js"
import { MATCHER_DEFAULTS } from "@/core/matcher-engine.js"
import { createStore } from "@/lib/store"

export type Mortgage = {
  price: number
  down: number
  rate: number
  years: number
  builtYear: number | null
  bankId: string
}
export type Rent = { monthly: number; years: number; growth: number }
export type Savings = { monthly: number; initial: number; years: number; rate: number; bankId: string }
export type MatcherProfile = { [K in keyof typeof MATCHER_DEFAULTS]: string | number | boolean | null }

const loan: Mortgage = { price: 60_000_000, down: 20, rate: 15, years: 20, builtYear: null, bankId: "manual" }

/** Inputs of every calculator. An unfinished number is NaN, which the page shows as an error. */
export const mortgageStore = createStore<Mortgage>(loan)
export const rentStore = createStore<Rent>({ monthly: 180_000, years: 10, growth: 0 })
export const rentMortgageStore = createStore<Mortgage>({ ...loan, price: 30_000_000 })
export const deltaStore = createStore<typeof DELTA_DEFAULTS>({ ...DELTA_DEFAULTS })
export const savingsStore = createStore<Savings>({ monthly: 100_000, initial: 0, years: 10, rate: 14, bankId: "manual" })
export const matcherStore = createStore<{ profile: MatcherProfile; evaluated: boolean }>({
  profile: { ...MATCHER_DEFAULTS } as MatcherProfile,
  evaluated: false,
})
/** City and market shared by the budget page, the home page and prices. */
export const placeStore = createStore<{ city: string; market: "new" | "resale" }>({ city: "Алматы", market: "new" })

type Bounds = Record<string, [min: number, max: number, integer?: boolean]>
export const BOUNDS = {
  mortgage: { price: [1, 1e11], down: [0, 100], rate: [0, 100], years: [1, 50, true] },
  rent: { monthly: [1, 1e7], years: [1, 50, true], growth: [0, 30] },
  savings: { monthly: [0, 1e9], initial: [0, 1e11], years: [1, 50, true], rate: [0, 100] },
  budget: { deposit: [0, 1e11], monthly: [0, 1e9], years: [1, 50, true], rate: [0, 100] },
} satisfies Record<string, Bounds>

export function validNumber(value: unknown, [min, max, integer]: [number, number, boolean?]) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value))
}
export function validInputs(group: keyof typeof BOUNDS, values: object | null | undefined): boolean {
  if (!values) return false
  const record = values as Record<string, unknown>
  if (group === "mortgage" && record.builtYear != null) {
    const year = record.builtYear
    if (!Number.isInteger(year) || (year as number) < 1800 || (year as number) > new Date().getFullYear()) return false
  }
  return Object.entries(BOUNDS[group] as Bounds).every(([key, range]) => validNumber(record[key], range))
}

/** Plans saved before the budget page changed hold a deposit and a payment: turn them back into a price. */
export function adoptBudget(values: { deposit: number; monthly: number; rate: number; years: number }) {
  const { price, down } = linkLoan({ ...values, price: NaN }, "monthly")
  mortgageStore.set({ ...loan, price, down, rate: values.rate, years: values.years })
}
