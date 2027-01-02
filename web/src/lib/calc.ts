import { linkLoan, purchasingPower } from "@/core/finance.js"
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
/** Rent terms, and what savings and home prices are expected to do meanwhile. */
export type Rent = { monthly: number; years: number; growth: number; deposit: number; priceGrowth: number }
export type Savings = { monthly: number; initial: number; years: number; rate: number; bankId: string }
export type MatcherProfile = { [K in keyof typeof MATCHER_DEFAULTS]: string | number | boolean | null }

const loan: Mortgage = { price: 60_000_000, down: 20, rate: 15, years: 20, builtYear: null, bankId: "manual" }

/** Inputs of every calculator. An unfinished number is NaN, which the page shows as an error. */
export const mortgageStore = createStore<Mortgage>(loan)
export const RENT_DEFAULTS: Rent = { monthly: 180_000, years: 10, growth: 6, deposit: 10, priceGrowth: 5 }
export const rentStore = createStore<Rent>(RENT_DEFAULTS)
export const rentMortgageStore = createStore<Mortgage>({ ...loan, price: 30_000_000 })
export const savingsStore = createStore<Savings>({ monthly: 100_000, initial: 0, years: 10, rate: 14, bankId: "manual" })
export const matcherStore = createStore<{ profile: MatcherProfile; evaluated: boolean }>({
  profile: { ...MATCHER_DEFAULTS } as MatcherProfile,
  evaluated: false,
})
/** What the visitor can pay each month: one answer for the flat and the developments on the home page. */
export const paymentStore = createStore({ monthly: 350_000 })
export const PAYMENT_LIMITS = { min: 100_000, max: 1_500_000, step: 10_000 }
/** City and market shared by the budget page, the home page and prices. */
export const placeStore = createStore<{ city: string; market: "new" | "resale" }>({ city: "Алматы", market: "new" })

/** Loan terms fit for an estimate: an unfinished field falls back to the default. */
export function usableTerms({ down, rate, years }: Mortgage) {
  return {
    down: Number.isFinite(down) && down < 100 ? down : loan.down,
    rate: Number.isFinite(rate) ? rate : loan.rate,
    years: Number.isInteger(years) && years > 0 ? years : loan.years,
  }
}
/** The price a monthly payment covers, the deposit included. */
export const priceForPayment = (monthly: number, { down, rate, years }: ReturnType<typeof usableTerms>) =>
  purchasingPower({ deposit: 0, monthly, years, rate }).principal / (1 - down / 100)

type Bounds = Record<string, [min: number, max: number, integer?: boolean]>
export const BOUNDS = {
  mortgage: { price: [1, 1e11], down: [0, 100], rate: [0, 100], years: [1, 50, true] },
  rent: { monthly: [1, 1e7], years: [1, 50, true], growth: [0, 30], deposit: [0, 60], priceGrowth: [-10, 40] },
  savings: { monthly: [0, 1e9], initial: [0, 1e11], years: [1, 50, true], rate: [0, 100] },
  budget: { deposit: [0, 1e11], monthly: [0, 1e9], years: [1, 50, true], rate: [0, 100] },
} satisfies Record<string, Bounds>

export function validNumber(value: unknown, [min, max, integer]: [number, number, boolean?]) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value))
}
export function validInputs(group: keyof typeof BOUNDS, values: object | null | undefined): boolean {
  if (!values) return false
  // Rent plans saved before the page had one calculation lack the last two numbers.
  const record = (group === "rent" ? { ...RENT_DEFAULTS, ...values } : values) as Record<string, unknown>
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
