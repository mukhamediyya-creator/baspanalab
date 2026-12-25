import { ChevronDownIcon, RotateCcwIcon } from "lucide-react"
import { useMemo } from "react"
import { BuildingYear } from "@/components/shared/building-year"
import { Capital } from "@/components/rent/capital"
import { CompareBars } from "@/components/rent/compare-bars"
import { useRangeError } from "@/components/rent/range-error"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { BankProgramInfo, BankProgramSelect } from "@/components/shared/bank-program"
import { BrandCard } from "@/components/shared/brand-card"
import { NumberField } from "@/components/shared/number-field"
import { Page, PageHeader } from "@/components/shared/page"
import { PageActions } from "@/components/shared/page-actions"
import { YearChart } from "@/components/shared/year-chart"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { FieldGroup } from "@/components/ui/field"
import { mortgage, rentComparison } from "@/core/finance.js"
import { BOUNDS, rentMortgageStore, rentStore, validInputs } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

function reset() {
  rentStore.reset()
  rentMortgageStore.reset()
}

export default function Rent() {
  const { t, tr, money, years } = useI18n()
  const rangeError = useRangeError()
  const rent = rentStore.use()
  const loan = rentMortgageStore.use()
  const setLoan = rentMortgageStore.set
  const valid = validInputs("rent", rent) && validInputs("mortgage", loan)
  const result = useMemo(() => (valid ? { ...rentComparison(loan, rent), loan: mortgage(loan) } : null), [loan, rent, valid])
  // Rounded first, so the difference always matches the two sums on screen.
  const difference = result ? Math.round(result.mortgage) - Math.round(result.rent) : NaN
  const period = years(rent.years)

  return (
    <Page>
      <PageHeader
        title={tr("Жалдау ма, ипотека ма?", "Снимать или брать ипотеку?", "Rent or take a mortgage?")}
        tab={t("rent")}
        description={t("rentIntro")}
      >
        <PageActions page="rent" name={t("rent")} />
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("rentInputs")}</CardTitle>
              <CardAction>
                <Button variant="ghost" size="sm" onClick={reset}>
                  <RotateCcwIcon data-icon="inline-start" />
                  {tr("Қайта бастау", "Сбросить", "Reset")}
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <NumberField
                  label={t("monthlyRent")}
                  value={rent.monthly}
                  onChange={(monthly) => rentStore.set({ monthly })}
                  money
                  unit="₸"
                  slider={{ min: 50_000, max: 1_000_000, step: 10_000 }}
                  error={rangeError(rent.monthly, BOUNDS.rent.monthly)}
                />
                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <NumberField
                    label={t("comparisonTerm")}
                    value={rent.years}
                    onChange={(next) => rentStore.set({ years: next })}
                    unit={t("years")}
                    error={rangeError(rent.years, BOUNDS.rent.years)}
                  />
                  <NumberField
                    label={tr("Жалдау ақысының өсімі", "Рост аренды", "Rent increase")}
                    value={rent.growth}
                    onChange={(growth) => rentStore.set({ growth })}
                    unit={tr("% жылына", "% в год", "% a year")}
                    error={rangeError(rent.growth, BOUNDS.rent.growth)}
                  />
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("mortgage")}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <FieldGroup>
                <NumberField
                  label={t("price")}
                  value={loan.price}
                  onChange={(price) => setLoan({ price })}
                  money
                  unit="₸"
                  slider={{ min: 5_000_000, max: 200_000_000, step: 500_000 }}
                  error={rangeError(loan.price, BOUNDS.mortgage.price)}
                />
                <BankProgramSelect id="rent-program" value={loan} onChange={(next) => setLoan(next)} />
                <div className="grid items-start gap-5 sm:grid-cols-2">
                  <NumberField
                    label={t("annualRate")}
                    value={loan.rate}
                    onChange={(rate) => setLoan({ rate })}
                    unit="%"
                    error={rangeError(loan.rate, BOUNDS.mortgage.rate)}
                  />
                  <NumberField
                    label={t("term")}
                    value={loan.years}
                    onChange={(next) => setLoan({ years: next })}
                    unit={t("years")}
                    error={rangeError(loan.years, BOUNDS.mortgage.years)}
                  />
                </div>
                <NumberField
                  label={t("downPercent")}
                  value={loan.down}
                  onChange={(down) => setLoan({ down })}
                  unit="%"
                  slider={{ min: 0, max: 90, step: 1 }}
                  error={rangeError(loan.down, BOUNDS.mortgage.down)}
                />
              </FieldGroup>
              <BankProgramInfo value={loan} />
              <BuildingYear year={loan.builtYear} onChange={(builtYear) => setLoan({ builtYear })} />
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <BrandCard aria-live="polite">
            {result ? (
              <>
                <div className="flex flex-col gap-2">
                  <h2 className="text-xl font-semibold">{t(difference > 0 ? "rentLess" : difference < 0 ? "mortgageLess" : "equal")}</h2>
                  <AnimatedNumber
                    className="text-4xl leading-none font-bold tracking-tight text-lime sm:text-6xl"
                    value={Math.abs(difference)}
                    format={money}
                  />
                  <p className="text-brand-muted">
                    {tr(`${period} ішіндегі төлемдер айырмасы`, `Разница выплат за ${period}`, `Difference in payments over ${period}`)}
                  </p>
                </div>
                <CompareBars
                  onBrand
                  format={money}
                  rows={[
                    { label: t("rentPaid"), value: result.rent, parts: [{ value: result.rent, className: "bg-chart-2" }] },
                    {
                      label: t("mortgagePaid"),
                      value: result.mortgage,
                      parts: [
                        { value: result.deposit, className: "bg-brand-foreground" },
                        { value: result.payments, className: "bg-brand-muted" },
                      ],
                      note: tr(
                        `Бастапқы жарна ${money(result.deposit)}, несие бойынша төлемдер ${money(result.payments)}`,
                        `Первый взнос ${money(result.deposit)}, выплаты по кредиту ${money(result.payments)}`,
                        `Down payment ${money(result.deposit)}, loan payments ${money(result.payments)}`
                      ),
                    },
                  ]}
                />
                <p className="text-brand-muted">
                  {tr(
                    "Бұл тек төленген ақша. Үйдің құны мен қалған қарыз ескерілген есеп: ",
                    "Это только выплаты. Расчёт с учётом стоимости жилья и остатка долга: ",
                    "This counts payments only. For the value of the home and the remaining debt, see "
                  )}
                  <a href="#capital" className="font-medium text-brand-foreground underline underline-offset-4">
                    {tr("соңында қай таңдауда көбірек қалады", "какой вариант оставит вам больше", "which choice leaves you with more")}
                  </a>
                </p>
              </>
            ) : (
              <h2 className="text-xl font-semibold">{t("invalidInputs")}</h2>
            )}
          </BrandCard>

          {result ? (
            <>
              <YearChart
                title={t("cashChart")}
                rows={result.rows}
                series={[
                  { key: "mortgage", label: t("mortgagePaid") },
                  { key: "rent", label: t("rentPaid") },
                ]}
              />
              <section className="flex flex-col gap-4 px-1">
                <h2 className="text-lg font-semibold">
                  {tr("Осы ипотека толық мерзімге", "Эта ипотека за весь срок", "This mortgage over its full term")}
                </h2>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-5 xl:grid-cols-4">
                  {[
                    [t("monthlyPayment"), result.loan.payment],
                    [t("loanAmount"), result.loan.principal],
                    [t("interest"), result.loan.interest],
                    [t("totalCost"), result.loan.total],
                  ].map(([label, value]) => (
                    <div key={label} className="flex flex-col gap-0.5">
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className="font-semibold tabular-nums">{money(value as number)}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </>
          ) : null}
          <Collapsible className="px-1">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" className="group/notes -ml-3 h-11">
                {t("assumptions")}
                <ChevronDownIcon data-icon="inline-end" className="transition-transform group-data-[state=open]/notes:rotate-180" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="flex flex-col gap-2 pt-2 text-sm text-muted-foreground">
              <p>{t("rentNote")}</p>
              <p>{t("modelNote")}</p>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>

      <Capital />
    </Page>
  )
}
