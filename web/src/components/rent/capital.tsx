import { CopyIcon, RotateCcwIcon, TriangleAlertIcon } from "lucide-react"
import { useMemo } from "react"
import { CompareBars } from "@/components/rent/compare-bars"
import { GrowthField } from "@/components/rent/growth-field"
import { useRangeError, type Range } from "@/components/rent/range-error"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { NumberField } from "@/components/shared/number-field"
import { SectionTitle } from "@/components/shared/page"
import { YearChart } from "@/components/shared/year-chart"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { LIMITS, breakEvenGrowth, breakEvenRate, deltaW, deltaWValid } from "@/core/delta-w.js"
import { deltaStore, rentMortgageStore, rentStore, validInputs } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

type Inputs = ReturnType<typeof deltaStore.get>
type Key = keyof Inputs

/** The same limits deltaWValid checks; years must be whole. */
const RANGES = Object.fromEntries(
  Object.entries(LIMITS).map(([key, [min, max]]) => [key, [min, max, key === "years" || key === "horizon"]])
) as unknown as Record<Key, Range>

/** Copies the numbers typed in the first half of the page into the model. */
function takeInputsAbove() {
  const { price, down, rate, years } = rentMortgageStore.get()
  const rent = rentStore.get()
  deltaStore.set({ price, downPct: down, rate, years, rent: rent.monthly, rentGrowth: rent.growth, horizon: rent.years })
}

function CapitalInputs({ value }: { value: Inputs }) {
  const { t, tr } = useI18n()
  const rangeError = useRangeError()
  const above = validInputs("rent", rentStore.use()) && validInputs("mortgage", rentMortgageStore.use())
  const perYear = tr("% жылына", "% в год", "% a year")
  const bind = (key: Key) => ({
    value: value[key],
    onChange: (next: number) => deltaStore.set({ [key]: next }),
    error: rangeError(value[key], RANGES[key]),
  })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{tr("Өз сандарыңызды қойыңыз", "Подставьте свои числа", "Put in your own numbers")}</CardTitle>
        <CardAction>
          <Button variant="ghost" size="sm" onClick={deltaStore.reset}>
            <RotateCcwIcon data-icon="inline-start" />
            {tr("Қайта бастау", "Сбросить", "Reset")}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-8">
        <Button variant="secondary" className="h-11 self-start" disabled={!above} onClick={takeInputsAbove}>
          <CopyIcon data-icon="inline-start" />
          {tr("Жоғарыдағы сандарды алу", "Взять числа сверху", "Use the numbers above")}
        </Button>
        <FieldSet>
          <FieldLegend className="font-semibold">{tr("Пәтер мен ипотека", "Квартира и ипотека", "Home and mortgage")}</FieldLegend>
          <FieldGroup className="gap-5">
            <NumberField label={tr("Пәтер бағасы", "Цена квартиры", "Home price")} money unit="₸" {...bind("price")} />
            <NumberField label={tr("Бастапқы жарна", "Первый взнос", "Down payment")} unit="%" {...bind("downPct")} />
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <NumberField label={tr("Ипотека мөлшерлемесі", "Ставка ипотеки", "Mortgage rate")} unit="%" {...bind("rate")} />
              <NumberField label={tr("Ипотека мерзімі", "Срок ипотеки", "Mortgage term")} unit={t("years")} {...bind("years")} />
            </div>
          </FieldGroup>
        </FieldSet>
        <FieldSet>
          <FieldLegend className="font-semibold">{tr("Жалдау", "Аренда", "Rent")}</FieldLegend>
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <NumberField label={tr("Айлық ақысы", "Плата в месяц", "Rent per month")} money unit="₸" {...bind("rent")} />
            <NumberField label={tr("Өсімі", "Рост", "Increase")} unit={perYear} {...bind("rentGrowth")} />
          </div>
        </FieldSet>
        <FieldSet>
          <FieldLegend className="font-semibold">{tr("Бюджет пен болжам", "Бюджет и допущения", "Budget and assumptions")}</FieldLegend>
          <FieldGroup className="gap-5">
            <NumberField
              label={tr("Ай сайынғы бюджет", "Месячный бюджет", "Monthly budget")}
              money
              unit="₸"
              description={tr(
                "Тұрғын үйге де, жинаққа да жұмсайтын ақшаңыз. Екі таңдауда бірдей.",
                "Всё, что вы тратите в месяц на жильё и откладываете. Одинаково для обоих вариантов.",
                "Everything you spend on housing and save in a month. The same for both choices."
              )}
              {...bind("budget")}
            />
            <div className="grid items-start gap-5 sm:grid-cols-2">
              <NumberField
                label={tr("Депозит кірісі (тиімді)", "Доходность депозита (эфф.)", "Deposit yield (effective)")}
                unit={perYear}
                {...bind("deposit")}
              />
              <NumberField label={tr("Есеп кезеңі", "Срок расчёта", "Period")} unit={t("years")} {...bind("horizon")} />
            </div>
            <GrowthField
              label={tr("Үй бағасының өсімі", "Рост цены жилья", "Home price growth")}
              unit={perYear}
              range={[-10, 40]}
              description={tr(
                "Баға төмендейді деп ойласаңыз, теріс сан қойыңыз.",
                "Если ждёте падения цен, поставьте отрицательное число.",
                "If you expect prices to fall, use a negative number."
              )}
              {...bind("priceGrowth")}
            />
          </FieldGroup>
        </FieldSet>
      </CardContent>
    </Card>
  )
}

/** What each choice leaves at the end: the home and the savings, less the debt. */
export function Capital() {
  const { tr, number, money, years } = useI18n()
  const inputs = deltaStore.use()
  const valid = deltaWValid(inputs).length === 0
  const result = useMemo(
    () => (valid ? { ...deltaW(inputs), growth: breakEvenGrowth(inputs), rate: breakEvenRate(inputs) } : null),
    [inputs, valid]
  )
  // The model is an estimate, so millions with two decimals say as much as it knows.
  const millions = (value: number) => (Number.isFinite(value) ? `${number(value / 1e6, 2)} ${tr("млн ₸", "млн ₸", "M ₸")}` : "—")
  const percent = (value: number | null) => (value === null ? "—" : `${number(value, 2)}%`)
  const period = years(inputs.horizon)
  const buyLabel = tr("Сатып алу", "Покупка", "Buy")
  const rentLabel = tr("Жалдау және жинақ", "Аренда и накопления", "Rent and save")
  const even = result !== null && Math.abs(result.delta) < 1e4

  const breakEven = (value: number | null, mine: number, range: string) =>
    value === null
      ? tr(`${range} аралығында теңесетін мән жоқ.`, `В пределах ${range} такого значения нет.`, `There is no such value within ${range}.`)
      : tr(
          `Осы мәнде екі таңдау теңеседі. Сізде ${number(mine, 2)}%.`,
          `При таком значении варианты равны. У вас ${number(mine, 2)}%.`,
          `The two choices are equal at this value. You have ${number(mine, 2)}%.`
        )

  return (
    <section id="capital" className="pt-20">
      <SectionTitle
        title={tr("Соңында қай таңдауда көбірек қалады?", "Какой вариант оставит вам больше?", "Which choice leaves you with more?")}
        description={tr(
          "Жоғарыда тек төленген ақша салыстырылды. Мұнда кезең соңында қолда не қалатыны есептеледі: үйдің құны мен жинақ, банкке қарызды шегергенде.",
          "Выше сравнивались только выплаты. Здесь считается, что останется у вас в конце срока: стоимость жилья и накопления за вычетом долга банку.",
          "The comparison above counts only payments. This one works out what you own at the end: the home and the savings, less the debt to the bank."
        )}
      />
      <div className="grid gap-x-10 gap-y-5 pb-8 md:grid-cols-3">
        {[
          [
            tr("Екеуіне бірдей ақша", "Одинаковые деньги", "The same money"),
            tr(
              "Екі таңдауда да бастапқы сома мен айлық бюджет бірдей.",
              "В обоих вариантах одинаковы стартовая сумма и месячный бюджет.",
              "Both choices start with the same sum and the same monthly budget."
            ),
          ],
          [
            buyLabel,
            tr(
              "Бастапқы сома жарнаға кетеді, ай сайын ипотека төленеді. Бюджеттен артылғаны депозитке салынады.",
              "Стартовая сумма идёт на взнос, каждый месяц платится ипотека. Остаток бюджета идёт на депозит.",
              "The starting sum goes to the down payment and the mortgage is paid monthly. What is left of the budget goes to a deposit."
            ),
          ],
          [
            rentLabel,
            tr(
              "Бастапқы сома бірден депозитке салынады, ай сайын жалдау ақысы төленеді. Артылғаны да депозитке түседі.",
              "Стартовая сумма сразу ложится на депозит, каждый месяц платится аренда. Остаток тоже идёт на депозит.",
              "The starting sum goes straight to a deposit and rent is paid monthly. What is left goes to the deposit too."
            ),
          ],
        ].map(([title, text]) => (
          <div key={title} className="flex flex-col gap-1">
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-6">
        <Card>
          <CardContent className="grid gap-8 text-base lg:grid-cols-2 lg:items-center lg:gap-12" aria-live="polite">
            {result ? (
              <>
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl font-semibold">
                    {even
                      ? tr("Нәтиже шамамен тең", "Результат почти одинаковый", "The result is about the same")
                      : result.delta > 0
                        ? tr(
                            "Осы жорамалдарда сатып алу тиімдірек",
                            "При этих допущениях выгоднее покупка",
                            "Under these assumptions buying leaves you with more"
                          )
                        : tr(
                            "Осы жорамалдарда жалдап, жинаған тиімдірек",
                            "При этих допущениях выгоднее аренда с накоплением",
                            "Under these assumptions renting and saving leaves you with more"
                          )}
                  </h3>
                  <AnimatedNumber
                    className="text-4xl leading-none font-bold tracking-tight sm:text-5xl"
                    value={Math.abs(result.delta)}
                    format={millions}
                  />
                  <p className="text-muted-foreground">
                    {tr(
                      `${period} өткен соң екі таңдаудың айырмасы`,
                      `Разница между вариантами через ${period}`,
                      `Difference between the two choices after ${period}`
                    )}
                  </p>
                </div>
                <CompareBars
                  format={millions}
                  rows={[
                    {
                      label: buyLabel,
                      value: result.buy,
                      parts: [
                        { value: result.equity, className: "bg-chart-1" },
                        { value: result.fundB, className: "bg-chart-3" },
                      ],
                      note: tr(
                        `Үйді сатып, қарызды жапқанда ${millions(result.equity)}, жинақта ${millions(result.fundB)}`,
                        `После продажи жилья и погашения долга ${millions(result.equity)}, накоплено ${millions(result.fundB)}`,
                        `${millions(result.equity)} after selling the home and clearing the debt, ${millions(result.fundB)} in savings`
                      ),
                    },
                    {
                      label: rentLabel,
                      value: result.rent,
                      parts: [{ value: result.rent, className: "bg-chart-2" }],
                      note: tr("Бәрі депозитте", "Всё на депозите", "All of it in the deposit"),
                    },
                  ]}
                />
              </>
            ) : (
              <p className="font-medium text-destructive lg:col-span-2">
                {tr(
                  "Енгізілген мәндерді тексеріңіз: шектен тыс немесе бос өріс бар.",
                  "Проверьте значения: есть пустое или недопустимое поле.",
                  "Check the values: a field is empty or out of range."
                )}
              </p>
            )}
          </CardContent>
        </Card>

        {result?.shortfall ? (
          <Alert className="border-transparent bg-warning-soft text-warning">
            <TriangleAlertIcon />
            <AlertTitle>{tr("Бюджет жетпейді", "Бюджета не хватает", "The budget is too small")}</AlertTitle>
            <AlertDescription className="text-warning">
              {tr(
                `${result.shortfall}-айдан бастап бюджет тұрғын үй шығынын жаппайды. Есепте жетіспеген ақша қарызға алынбайды: ол айларда жинаққа 0 ₸ салынады. Сондықтан нәтиже нақты емес, бюджетті көбейтіп көріңіз.`,
                `С месяца ${result.shortfall} бюджет не покрывает расходы на жильё. Недостающие деньги в расчёте не занимаются: в такие месяцы в накопления идёт 0 ₸. Поэтому результат неточен, попробуйте увеличить бюджет.`,
                `From month ${result.shortfall} the budget does not cover housing costs. The model does not borrow the gap: in those months 0 ₸ goes to savings. The result is therefore not exact, so try a larger budget.`
              )}
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <CapitalInputs value={inputs} />
          <div className="flex flex-col gap-8 lg:sticky lg:top-24">
            {result ? (
              <>
                <YearChart
                  title={tr("Капитал жыл сайын қалай өседі", "Как растёт капитал по годам", "How the capital grows by year")}
                  description={tr(
                    "Сол жылы бәрін сатып, қарызды жапқанда қолда қалатын сома",
                    "Сколько осталось бы, если в этом году всё продать и закрыть долг",
                    "What would be left if everything were sold and the debt cleared that year"
                  )}
                  rows={result.rows}
                  series={[
                    { key: "buy", label: buyLabel },
                    { key: "rent", label: rentLabel },
                  ]}
                />
                <dl className="grid gap-x-8 gap-y-6 px-1 sm:grid-cols-2">
                  {[
                    [
                      tr("Ипотека төлемі", "Платёж по ипотеке", "Mortgage payment"),
                      money(result.payment),
                      tr("айына", "в месяц", "a month"),
                    ],
                    [
                      tr("Қарыз қалдығы", "Остаток долга", "Remaining debt"),
                      millions(result.debt),
                      tr(`${period} өткен соң`, `через ${period}`, `after ${period}`),
                    ],
                    [
                      tr("Баға өсімінің шегі", "Граничный рост цены", "Break-even price growth"),
                      percent(result.growth),
                      breakEven(result.growth, inputs.priceGrowth, "−10–40%"),
                    ],
                    [
                      tr("Ипотека мөлшерлемесінің шегі", "Граничная ставка ипотеки", "Break-even mortgage rate"),
                      percent(result.rate),
                      breakEven(result.rate, inputs.rate, "0–60%"),
                    ],
                  ].map(([label, value, note]) => (
                    <div key={label} className="flex flex-col gap-0.5">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
                      <dd className="text-sm text-muted-foreground">{note}</dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : null}
            <p className="px-1 text-sm text-muted-foreground">
              {tr(
                `Айырма (ΔW) = сатып алудағы капитал − жалдаудағы капитал. Бұл болжам емес, модель. Баға өсімі, жалдау өсімі, депозит және мөлшерлеме кезең бойы тұрақты деп алынады. Ұстау шығыны жылына ${number(inputs.upkeepPct, 2)}%, сату шығыны ${number(inputs.salePct, 2)}%, сатып алу шығыны ${number(inputs.buyCostPct, 2)}%. Нәтиже қаржылық кеңес емес.`,
                `Разница (ΔW) = капитал при покупке − капитал при аренде. Это не прогноз, а модель. Рост цен, рост аренды, депозит и ставка постоянны весь период. Содержание жилья ${number(inputs.upkeepPct, 2)}% в год, расходы при продаже ${number(inputs.salePct, 2)}%, при покупке ${number(inputs.buyCostPct, 2)}%. Результат не является финансовым советом.`,
                `Difference (ΔW) = capital when buying − capital when renting. This is a model, not a forecast. Price growth, rent growth, deposit yield and mortgage rate stay constant. Upkeep is ${number(inputs.upkeepPct, 2)}% a year, selling costs ${number(inputs.salePct, 2)}%, buying costs ${number(inputs.buyCostPct, 2)}%. Not financial advice.`
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
