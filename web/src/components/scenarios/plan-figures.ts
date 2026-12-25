import { savingsResult } from "@/components/savings/deposit"
import { mortgage, purchasingPower, rentComparison } from "@/core/finance.js"
import type { Mortgage, Rent, Savings } from "@/lib/calc"
import type { I18n } from "@/lib/i18n"
import type { Plan } from "@/lib/plans"

type Figures = { label: string; value: string; details: string }

/** The one number a saved plan is about, worked out again from its values, and the inputs behind it. */
export function planFigures(plan: Plan, { t, tr, money, number, years }: I18n): Figures {
  if (plan.page === "savings") {
    const values = plan.values as Savings
    return {
      label: t("finalSavings"),
      value: money(savingsResult(values).balance),
      details:
        (values.initial > 0
          ? tr(`Басында ${money(values.initial)}, `, `Сначала ${money(values.initial)}, затем `, `${money(values.initial)} to start, then `)
          : "") +
        tr(
          `${years(values.years)}, айына ${money(values.monthly)}, жылына ${number(values.rate, 2)}%`,
          `${years(values.years)} по ${money(values.monthly)} в месяц под ${number(values.rate, 2)}%`,
          `${years(values.years)} of ${money(values.monthly)} a month at ${number(values.rate, 2)}%`
        ),
    }
  }
  if (plan.page === "rent") {
    const values = plan.values as Rent
    const result = rentComparison(plan.mortgage as Mortgage, values)
    const difference = Math.round(result.mortgage) - Math.round(result.rent)
    return {
      label: t(difference > 0 ? "rentLess" : difference < 0 ? "mortgageLess" : "equal"),
      value: money(Math.abs(difference)),
      details: tr(
        `${years(values.years)}, жалдау айына ${money(values.monthly)}`,
        `За ${years(values.years)}, аренда ${money(values.monthly)} в месяц`,
        `Over ${years(values.years)}, rent ${money(values.monthly)} a month`
      ),
    }
  }
  if (plan.page === "matcher") {
    const { price, income } = plan.values as { price: number; income: number }
    return {
      label: t("price"),
      value: money(price),
      details: tr(`Табыс айына ${money(income)}`, `Доход ${money(income)} в месяц`, `Income ${money(income)} a month`),
    }
  }
  // Plans saved before the budget page changed hold a payment and give the price; newer ones the other way round.
  const old = plan.page === "budget"
  const loan = plan.values as Mortgage & { deposit: number; monthly: number }
  const price = old ? purchasingPower(loan).price : loan.price
  return {
    label: t("monthlyPayment"),
    value: money(old ? loan.monthly : mortgage(loan).payment),
    details: tr(
      `Үй ${money(price)}, ${years(loan.years)}, жылына ${number(loan.rate, 2)}%`,
      `Жильё ${money(price)}, ${years(loan.years)} под ${number(loan.rate, 2)}%`,
      `Home ${money(price)}, ${years(loan.years)} at ${number(loan.rate, 2)}%`
    ),
  }
}
