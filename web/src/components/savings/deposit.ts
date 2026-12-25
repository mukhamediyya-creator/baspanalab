import { depositById, deposits, STATE_PREMIUM } from "@/core/deposits.js"
import { savings } from "@/core/finance.js"
import type { Savings } from "@/lib/calc"

export type Deposit = (typeof deposits)[number]

/** Otbasy Bank asks for at least this many years of saving before the state premium is paid. */
const PREMIUM_YEARS = 3
export const premiumTooEarly = (deposit: Deposit | undefined, years: number) => !!deposit?.premium && years < PREMIUM_YEARS

const premiumOf = (deposit: Deposit | undefined) => (deposit?.premium ? STATE_PREMIUM : null)
// finance.js is plain JavaScript: its `= null` default hides the shape of the premium.
const grow = savings as (values: Savings, premium: typeof STATE_PREMIUM | null) => ReturnType<typeof savings>

/** Growth of the visitor's savings at the bank they chose. */
export const savingsResult = (values: Savings) => grow(values, premiumOf(depositById(values.bankId)))

/** The same contributions in every bank at its published rate, best result first. */
export const compareDeposits = (values: Savings) =>
  deposits
    .map((deposit) => ({ deposit, sum: grow({ ...values, rate: deposit.rate }, premiumOf(deposit)).balance }))
    .sort((a, b) => b.sum - a.sum)

/** Smallest monthly contribution that reaches `target` within the term, rounded up to 1,000. */
export function monthlyFor(target: number, values: Savings) {
  let low = values.monthly
  let high = low + target / (values.years * 12)
  for (let step = 0; step < 40; step++) {
    const middle = (low + high) / 2
    if (savingsResult({ ...values, monthly: middle }).balance < target) low = middle
    else high = middle
  }
  return Math.ceil(high / 1000) * 1000
}

/** "BCC · Моя цель" is stored as one string: the bank and its product are shown separately. */
export const depositTitle = (deposit: Deposit) => deposit.name.split(" · ")[0]
export const depositProduct = (deposit: Deposit) => (deposit.premium ? null : deposit.name.split(" · ")[1])
