import { RotateCcwIcon } from "@/components/icons"
import { useMemo } from "react"
import { depositTitle, savingsResult } from "@/components/savings/deposit"
import { DepositInfo, DepositPicker } from "@/components/savings/deposit-picker"
import { DownPaymentCheck } from "@/components/savings/down-payment-check"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { BrandCard } from "@/components/shared/brand-card"
import { NumberField } from "@/components/shared/number-field"
import { Page, PageHeader } from "@/components/shared/page"
import { PageActions } from "@/components/shared/page-actions"
import { ShareBar } from "@/components/shared/share-bar"
import { YearChart } from "@/components/shared/year-chart"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { depositById } from "@/core/deposits.js"
import { BOUNDS, savingsStore, validInputs, validNumber } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

export default function Savings() {
  const { t, tr, money, number, years } = useI18n()
  const plan = savingsStore.use()
  const valid = validInputs("savings", plan)
  const result = useMemo(() => (valid ? savingsResult(plan) : null), [plan, valid])
  const set = savingsStore.set
  const deposit = depositById(plan.bankId)
  // An edited rate is no longer the bank's own, so the bank is not named next to it.
  const published = deposit?.rate === plan.rate ? deposit : undefined
  const balance = result?.balance ?? NaN
  const error = (key: keyof typeof BOUNDS.savings) => {
    if (validNumber(plan[key], BOUNDS.savings[key])) return undefined
    const [min, max] = BOUNDS.savings[key]
    if (key === "years")
      return tr(
        `${min} мен ${max} аралығында бүтін сан жазыңыз`,
        `Введите целое число от ${min} до ${max}`,
        `Enter a whole number from ${min} to ${max}`
      )
    return tr(
      `${number(min)} мен ${number(max)} аралығында жазыңыз`,
      `Введите от ${number(min)} до ${number(max)}`,
      `Enter ${number(min)} to ${number(max)}`
    )
  }

  return (
    <Page>
      <PageHeader
        title={tr("Қанша ақша жинайсыз?", "Сколько вы накопите?", "How much will you save?")}
        tab={t("savings")}
        description={tr(
          "Бастапқы сома мен ай сайынғы салымды жазыңыз. Алты банктің қайсысында көбірек жиналатыны бірден көрінеді.",
          "Укажите начальную сумму и ежемесячный взнос. Сразу видно, в каком из шести банков накопится больше.",
          "Enter a starting sum and a monthly contribution to see which of six banks leaves you with more."
        )}
      >
        <PageActions page="savings" name={t("savings")} />
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                <h2>{t("savingsInputs")}</h2>
              </CardTitle>
              <CardAction>
                <Button variant="ghost" size="sm" className="-my-2 h-11" onClick={savingsStore.reset}>
                  <RotateCcwIcon data-icon="inline-start" />
                  {tr("Қайта бастау", "Сбросить", "Reset")}
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <NumberField
                  label={t("initial")}
                  value={plan.initial}
                  onChange={(initial) => set({ initial })}
                  money
                  unit="₸"
                  slider={{ min: 0, max: 50_000_000, step: 100_000 }}
                  error={error("initial")}
                />
                <NumberField
                  label={t("monthlyContribution")}
                  value={plan.monthly}
                  onChange={(monthly) => set({ monthly })}
                  money
                  unit="₸"
                  slider={{ min: 0, max: 1_000_000, step: 10_000 }}
                  error={error("monthly")}
                />
                <NumberField
                  label={t("savingTerm")}
                  value={plan.years}
                  onChange={(next) => set({ years: next })}
                  unit={t("years")}
                  slider={{ min: 1, max: 30, step: 1 }}
                  error={error("years")}
                />
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                <h2 id="deposit-title">{tr("Ақшаны қайда сақтайсыз?", "Где хранить деньги?", "Where will you keep the money?")}</h2>
              </CardTitle>
              <CardDescription>
                {validNumber(plan.years, BOUNDS.savings.years)
                  ? tr(
                      `Сіздің салымыңызбен әр банкте ${years(plan.years)}дан кейін жиналатын сома.`,
                      `Сумма, которая накопится в каждом банке через ${years(plan.years)} с вашими взносами.`,
                      `What your contributions become at each bank in ${years(plan.years)}.`
                    )
                  : t("invalidInputs")}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <DepositPicker value={plan} labelledBy="deposit-title" />
              <NumberField
                label={t("annualRate")}
                value={plan.rate}
                onChange={(rate) => set({ rate })}
                unit="%"
                error={error("rate")}
                description={
                  published
                    ? tr(
                        "Банк мөлшерлемесі қойылды. Оны өзгерте аласыз.",
                        "Подставлена ставка банка. Её можно изменить.",
                        "The bank’s rate is filled in. You can change it."
                      )
                    : undefined
                }
              />
              <DepositInfo value={plan} premium={result?.premium ?? NaN} />
            </CardContent>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-24">
          <BrandCard>
            <div className="flex flex-col gap-2">
              <h2 className="text-brand-muted">{t("finalSavings")}</h2>
              {/* The counting digits stay silent; screen readers hear the final sum once. */}
              <span aria-hidden>
                <AnimatedNumber
                  className={cn(
                    "leading-none font-bold tracking-tight wrap-anywhere",
                    money(balance).length > 14 ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl xl:text-6xl"
                  )}
                  value={balance}
                  format={money}
                />
              </span>
              <output className="sr-only">{result ? money(balance) : t("invalidInputs")}</output>
              <p className={cn(result && "text-brand-muted")}>
                {result
                  ? tr(
                      `${years(plan.years)}, айына ${money(plan.monthly)}, жылына ${number(plan.rate, 2)}%`,
                      `${years(plan.years)} по ${money(plan.monthly)} в месяц под ${number(plan.rate, 2)}% годовых`,
                      `${years(plan.years)} of ${money(plan.monthly)} a month at ${number(plan.rate, 2)}% a year`
                    ) + (published ? `, ${depositTitle(published)}` : "")
                  : t("invalidInputs")}
              </p>
            </div>
            {result ? (
              <ShareBar
                onBrand
                parts={[
                  { label: t("contributions"), value: result.contributed, text: money(result.contributed), className: "bg-brand-muted" },
                  {
                    label: tr("Банк қосқан пайыз", "Проценты банка", "Bank interest"),
                    value: result.interest - result.premium,
                    text: money(result.interest - result.premium),
                    className: "bg-lime",
                  },
                  ...(result.premium > 0
                    ? [
                        {
                          label: tr("Мемлекет сыйлығы", "Премия государства", "State premium"),
                          value: result.premium,
                          text: money(result.premium),
                          className: "bg-chart-2",
                        },
                      ]
                    : []),
                ]}
              />
            ) : null}
          </BrandCard>
          {result ? <DownPaymentCheck value={plan} result={result} /> : null}
        </div>
      </div>

      {result ? (
        <YearChart
          className="mt-6"
          title={t("growthChart")}
          rows={result.rows}
          series={[
            { key: "balance", label: tr("Жиналған сома", "Накоплено", "Savings") },
            { key: "contributed", label: t("contributions") },
          ]}
        />
      ) : null}
      <p className="mt-6 max-w-3xl text-sm text-muted-foreground">{t("savingsNote")}</p>
    </Page>
  )
}
