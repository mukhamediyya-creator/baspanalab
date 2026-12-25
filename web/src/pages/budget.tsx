import { RotateCcwIcon } from "lucide-react"
import { useEffect, useMemo } from "react"
import { Link, useLocation } from "react-router"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { BankProgramInfo, BankProgramSelect } from "@/components/shared/bank-program"
import { BuildingYear } from "@/components/shared/building-year"
import { BrandCard } from "@/components/shared/brand-card"
import { CityAreas } from "@/components/shared/city-areas"
import { NumberField } from "@/components/shared/number-field"
import { Page, PageHeader } from "@/components/shared/page"
import { PageActions } from "@/components/shared/page-actions"
import { ShareBar } from "@/components/shared/share-bar"
import { YearChart } from "@/components/shared/year-chart"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { mortgage } from "@/core/finance.js"
import { BOUNDS, mortgageStore, validInputs, validNumber } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

export default function Budget() {
  const { t, tr, money, number, years } = useI18n()
  const { hash } = useLocation()
  const loan = mortgageStore.use()
  const valid = validInputs("mortgage", loan)
  const result = useMemo(() => (valid ? mortgage(loan) : null), [loan, valid])
  const rows = useMemo(
    () => (result?.schedule ?? []).map((row) => ({ year: row.month / 12, balance: row.balance, interest: row.interestPaid })),
    [result]
  )
  const set = mortgageStore.set
  const error = (key: keyof typeof BOUNDS.mortgage) => {
    const [min, max] = BOUNDS.mortgage[key]
    return validNumber(loan[key], BOUNDS.mortgage[key])
      ? undefined
      : tr(
          `${number(min)} мен ${number(max)} аралығында жазыңыз`,
          `Введите от ${number(min)} до ${number(max)}`,
          `Enter ${number(min)} to ${number(max)}`
        )
  }

  useEffect(() => {
    if (hash === "#area") document.getElementById("area")?.scrollIntoView({ behavior: "smooth" })
  }, [hash])

  return (
    <Page>
      <PageHeader
        title={t("budgetTitle")}
        tab={tr("Ипотека калькуляторы", "Ипотечный калькулятор", "Mortgage calculator")}
        description={t("budgetIntro")}
      >
        <PageActions page="mortgage" name={tr("Ипотека", "Ипотека", "Mortgage")} />
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("budgetInputs")}</CardTitle>
            <CardAction>
              <Button variant="ghost" size="sm" onClick={mortgageStore.reset}>
                <RotateCcwIcon data-icon="inline-start" />
                {tr("Қайта бастау", "Сбросить", "Reset")}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <FieldGroup>
              <NumberField
                label={t("price")}
                value={loan.price}
                onChange={(price) => set({ price })}
                money
                unit="₸"
                slider={{ min: 5_000_000, max: 200_000_000, step: 500_000 }}
                error={error("price")}
              />
              <BankProgramSelect id="program" value={loan} onChange={(next) => set(next)} />
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField label={t("annualRate")} value={loan.rate} onChange={(rate) => set({ rate })} unit="%" error={error("rate")} />
                <NumberField
                  label={t("term")}
                  value={loan.years}
                  onChange={(next) => set({ years: next })}
                  unit={t("years")}
                  error={error("years")}
                />
              </div>
              <NumberField
                label={t("downPercent")}
                value={loan.down}
                onChange={(down) => set({ down })}
                unit="%"
                slider={{ min: 0, max: 90, step: 1 }}
                error={error("down")}
              />
            </FieldGroup>
            <div
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-3xl bg-lime px-5 py-4 text-lime-foreground"
              aria-live="polite"
            >
              <span className="font-medium">{tr("Барлық мерзімде төлейсіз", "Заплатите за всё время", "You pay over the whole term")}</span>
              <AnimatedNumber className="text-2xl font-bold" value={result?.total ?? NaN} format={money} />
            </div>
            <BankProgramInfo value={loan} />
            <BuildingYear year={loan.builtYear} onChange={(builtYear) => set({ builtYear })} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <BrandCard aria-live="polite">
            <div className="flex flex-col gap-2">
              <h2 className="text-brand-muted">{t("monthlyPayment")}</h2>
              <AnimatedNumber
                className="text-5xl leading-none font-bold tracking-tight sm:text-6xl"
                value={result?.payment ?? NaN}
                format={money}
              />
              {result ? (
                <p className="text-brand-muted">
                  {tr(
                    `${years(loan.years)} бойы, жылына ${number(loan.rate, 2)}%`,
                    `${years(loan.years)} под ${number(loan.rate, 2)}% годовых`,
                    `For ${years(loan.years)} at ${number(loan.rate, 2)}% a year`
                  )}
                </p>
              ) : (
                <p>{t("invalidInputs")}</p>
              )}
            </div>
            {result ? (
              <ShareBar
                onBrand
                parts={[
                  { label: t("downAmount"), value: result.deposit, text: money(result.deposit), className: "bg-lime" },
                  { label: t("loanAmount"), value: result.principal, text: money(result.principal), className: "bg-[#5fd3a8]" },
                  { label: t("interest"), value: result.interest, text: money(result.interest), className: "bg-[#e8b65a]" },
                ]}
              />
            ) : null}
          </BrandCard>
          {result ? (
            <YearChart
              title={t("repaymentChart")}
              rows={rows}
              series={[
                { key: "balance", label: t("balance") },
                { key: "interest", label: t("interestAccum") },
              ]}
            />
          ) : null}
        </div>
      </div>

      <section id="area" className="pt-20">
        <CityAreas sum={result ? loan.price : NaN} />
      </section>

      <section
        className="mt-16 flex flex-col items-start gap-5 rounded-4xl bg-secondary p-6 text-secondary-foreground sm:p-10 md:flex-row md:items-center md:justify-between"
        data-print="hide"
      >
        <div className="flex max-w-xl flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">
            {tr("Қай бағдарлама сізге сәйкес келеді?", "Какая программа подходит именно вам?", "Which programme fits you?")}
          </h2>
          <p className="text-muted-foreground">
            {tr(
              "Табысыңыз бен отбасы жағдайыңызды жазсаңыз, он бір бағдарламаны тексеріп, себебін көрсетеміз.",
              "Укажите доход и семейное положение: проверим одиннадцать программ и покажем причины.",
              "Enter your income and family status and we check eleven programmes and show why."
            )}
          </p>
        </div>
        <Button asChild size="lg">
          <Link to="/matcher">{tr("Ипотеканы іріктеу", "Подобрать ипотеку", "Match a mortgage")}</Link>
        </Button>
      </section>
    </Page>
  )
}
