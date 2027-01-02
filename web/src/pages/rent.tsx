import { ChevronDownIcon, RotateCcwIcon } from "@/components/icons"
import { useMemo } from "react"
import { BuildingYear } from "@/components/shared/building-year"
import { CompareBars } from "@/components/rent/compare-bars"
import { GrowthField } from "@/components/rent/growth-field"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { buyOrRent } from "@/core/delta-w.js"
import { BOUNDS, rentMortgageStore, rentStore, validInputs } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

function reset() {
  rentStore.reset()
  rentMortgageStore.reset()
}

export default function Rent() {
  const { t, tr, number, money, years } = useI18n()
  const rangeError = useRangeError()
  const rent = rentStore.use()
  const loan = rentMortgageStore.use()
  const setLoan = rentMortgageStore.set
  const valid = validInputs("rent", rent) && validInputs("mortgage", loan)
  const result = useMemo(() => (valid ? buyOrRent(loan, rent) : null), [loan, rent, valid])
  // An estimate over years: millions with two decimals say as much as it knows.
  const millions = (value: number) => (Math.abs(value) < 5_000 ? money(0) : `${number(value / 1e6, 2)}\u00a0${tr("млн ₸", "млн ₸", "M ₸")}`)
  const buyLabel = tr("Сатып алу", "Покупка", "Buy")
  const rentLabel = tr("Жалдау", "Аренда", "Rent")
  const perYear = tr("% жылына", "% в год", "% a year")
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

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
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
                    unit={perYear}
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

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{tr("Жинақ пен баға", "Накопления и цены", "Savings and prices")}</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <NumberField
                  label={tr("Депозит кірісі", "Доход по депозиту", "Deposit yield")}
                  value={rent.deposit}
                  onChange={(deposit) => rentStore.set({ deposit })}
                  unit={perYear}
                  error={rangeError(rent.deposit, BOUNDS.rent.deposit)}
                />
                <GrowthField
                  label={tr("Үй бағасының өсімі", "Рост цены жилья", "Home price growth")}
                  value={rent.priceGrowth}
                  onChange={(priceGrowth) => rentStore.set({ priceGrowth })}
                  unit={perYear}
                  range={[-10, 40]}
                  description={tr(
                    "Баға төмендейді деп ойласаңыз, теріс сан қойыңыз.",
                    "Если ждёте падения цен, поставьте отрицательное число.",
                    "If you expect prices to fall, use a negative number."
                  )}
                  error={rangeError(rent.priceGrowth, BOUNDS.rent.priceGrowth)}
                />
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          <BrandCard aria-live="polite">
            {result ? (
              <>
                <div className="flex flex-col gap-2">
                  <h2 className="text-xl font-semibold">{t(result.delta > 0 ? "buyWins" : "rentWins")}</h2>
                  <AnimatedNumber
                    className="text-4xl leading-none font-bold tracking-tight text-lime sm:text-6xl"
                    value={Math.abs(result.delta)}
                    format={millions}
                  />
                  <p className="text-brand-muted">
                    {tr(
                      `${period} өткен соң қолыңызда осынша артық қалады`,
                      `На столько больше у вас останется через ${period}`,
                      `This much more is left after ${period}`
                    )}
                  </p>
                </div>
                <CompareBars
                  onBrand
                  format={millions}
                  rows={[
                    {
                      label: tr("Сатып алсаңыз қалады", "Останется, если купить", "Left if you buy"),
                      value: result.buy,
                      parts: [
                        { value: result.equity, className: "bg-brand-foreground" },
                        { value: result.fundB, className: "bg-brand-muted" },
                      ],
                    },
                    {
                      label: tr("Жалдасаңыз қалады", "Останется, если снимать", "Left if you rent"),
                      value: result.rent,
                      parts: [{ value: result.rent, className: "bg-chart-2" }],
                    },
                  ]}
                />
                {result.breakEven === null ? null : (
                  <p className="text-brand-muted">
                    {tr(
                      `Үй жылына ${number(result.breakEven, 1)}%-дан жылдам қымбаттаса, сатып алған тиімді. Сіз ${number(rent.priceGrowth, 1)}% қойдыңыз.`,
                      `Покупка выгоднее, если жильё дорожает быстрее ${number(result.breakEven, 1)}% в год. У вас стоит ${number(rent.priceGrowth, 1)}%.`,
                      `Buying wins if homes rise by more than ${number(result.breakEven, 1)}% a year. You have ${number(rent.priceGrowth, 1)}%.`
                    )}
                  </p>
                )}
              </>
            ) : (
              <h2 className="text-xl font-semibold">{t("invalidInputs")}</h2>
            )}
          </BrandCard>

          {result ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{tr("Бұл қалай шықты", "Из чего это сложилось", "How this adds up")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table className="text-sm sm:text-base">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="pl-0">
                          <span className="sr-only">{tr("Көрсеткіш", "Показатель", "Figure")}</span>
                        </TableHead>
                        <TableHead className="text-right">{buyLabel}</TableHead>
                        <TableHead className="pr-0 text-right">{rentLabel}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[
                        [
                          tr("Бірінші айдағы төлем", "Платёж в первый месяц", "First monthly payment"),
                          money(result.payment),
                          money(rent.monthly),
                        ],
                        [
                          tr(`${period} ішінде төлейсіз`, `Отдадите за ${period}`, `Paid over ${period}`),
                          millions(result.paidBuy),
                          millions(result.paidRent),
                        ],
                        [
                          tr("Үйдің құны, қарызды шегергенде", "Жильё за вычетом долга", "Home less the debt"),
                          millions(result.equity),
                          tr("жоқ", "нет", "none"),
                        ],
                        [
                          tr("Депозитте жиналады", "Накопится на депозите", "Saved in the deposit"),
                          millions(result.fundB),
                          millions(result.rent),
                        ],
                        [tr("Барлығы қалады", "Всего останется", "Left in total"), millions(result.buy), millions(result.rent)],
                      ].map(([label, buy, renting]) => (
                        <TableRow key={label} className="last:font-semibold">
                          <TableCell className="pl-0 whitespace-normal">{label}</TableCell>
                          <TableCell className="text-right tabular-nums">{buy}</TableCell>
                          <TableCell className="pr-0 text-right tabular-nums">{renting}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
              <YearChart
                title={tr("Жыл сайын қанша қалады", "Сколько останется по годам", "What is left, year by year")}
                rows={result.rows}
                series={[
                  { key: "buy", label: buyLabel },
                  { key: "rent", label: rentLabel },
                ]}
              />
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
    </Page>
  )
}
