import { LeadDialog } from "@/components/leads/lead-dialog"
import { loanOf, loanStore, suggest, work, type City, type Flat, type Kind, type PROGRAMMES } from "@/components/gbg/loan/programmes"
import { BrandCard } from "@/components/shared/brand-card"
import { NumberField } from "@/components/shared/number-field"
import { Button } from "@/components/ui/button"
import { FieldTitle } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useI18n } from "@/lib/i18n"

const PRICE = { min: 10_000_000, max: 150_000_000, step: 500_000 }
const THIS_YEAR = new Date().getFullYear()
const upTo = (value: number, step: number) => Math.ceil(value / step) * step
const numberOr = (value: number | null, other: number) => (value !== null && Number.isFinite(value) ? value : other)

/** An ordinary mortgage calculator: price, deposit and term in, the payment out. The terms are those of GBG's programmes. */
export function Calculator({ name, city, kinds, flats }: { name: string; city: City; kinds: typeof PROGRAMMES; flats: Flat[] }) {
  const { tr, money, number, compact, years: yearsText } = useI18n()
  const typed = loanStore.use()
  const ids = kinds.map((item) => item.kind)
  const cheapest = flats.length ? Math.min(...flats.map((flat) => flat.least * flat.perMetre)) : 30_000_000
  const price = Math.max(1_000_000, numberOr(typed.price, Math.round(cheapest)))
  const kind = typed.kind && ids.includes(typed.kind) ? typed.kind : suggest(price, ids, city)
  const loan = loanOf(kind)
  const programme = kinds.find((item) => item.kind === kind)!
  const years = numberOr(typed.years, loan.usual)
  const result = work({ price, own: numberOr(typed.own, 0), years, kind, city })
  const { needed, own, credit, firstYears, laterYears } = result
  const least = upTo(needed, 1000)
  const short = typed.own !== null && !(typed.own >= needed)
  const percent = (value: number) => number((value / price) * 100, 1)
  const rounded = (value: number) => money(Math.round(value / 100) * 100)

  const sizes = flats
    .map((flat) => ({ ...flat, area: Math.min(flat.most, Math.floor((price / flat.perMetre) * 100) / 100 + 0.01) }))
    .filter((flat) => flat.area >= flat.least)
  const biggest = Math.max(0, ...flats.map((flat) => flat.most * flat.perMetre))
  const best = sizes.at(-1)
  const here = !flats.length
    ? tr(
        `${name} бағасы жарияланбаған, оны GBG-ден сұраңыз.`,
        `Цена ${name} не опубликована, спросите её у GBG.`,
        `The price of ${name} is not published; ask GBG for it.`
      )
    : price > biggest
      ? tr(
          `${name} кешеніндегі ең үлкен пәтер ${compact(biggest)} ₸ тұрады.`,
          `Самая большая квартира в ${name} стоит ${compact(biggest)} ₸.`,
          `The largest flat in ${name} costs ${compact(biggest)} ₸.`
        )
      : best
        ? tr(
            `Осы бағаға ${name} кешенінде ${best.rooms} бөлме, ${number(best.area, 1)} m² дейін пәтер бар.`,
            `За эту цену в ${name} есть ${best.rooms}-комнатная до ${number(best.area, 1)} m².`,
            `For this price ${name} has a ${best.rooms}-room flat up to ${number(best.area, 1)} m².`
          )
        : tr(
            `${name} кешенінде пәтер ${compact(cheapest)} ₸-ден басталады.`,
            `В ${name} квартиры от ${compact(cheapest)} ₸.`,
            `Flats in ${name} start at ${compact(cheapest)} ₸.`
          )

  const facts: [string, string][] = [
    [tr("Пәтер бағасы", "Цена квартиры", "Flat price"), money(price)],
    [tr(`Бастапқы жарна, ${percent(own)}%`, `Первый взнос, ${percent(own)}%`, `Deposit, ${percent(own)}%`), money(Math.round(own))],
    [tr("Несиеге", "В кредит", "On credit"), money(Math.round(credit))],
    [
      tr("Жылдық пайыз", "Ставка в год", "Yearly rate"),
      tr(`${loan.rate}%, кейін 3.5–5%`, `${loan.rate}%, потом 3.5–5%`, `${loan.rate}%, then 3.5–5%`),
    ],
    [
      tr("Мерзімі", "Срок", "Term"),
      tr(
        `${yearsText(result.years)}, ${THIS_YEAR + result.years} жылға дейін`,
        `${yearsText(result.years)}, до ${THIS_YEAR + result.years} года`,
        `${yearsText(result.years)}, until ${THIS_YEAR + result.years}`
      ),
    ],
    ...(result.total !== null && result.overpaid !== null
      ? ([
          [tr("Артық төлем", "Переплата", "Overpayment"), `${compact(result.overpaid)} ₸`],
          [tr("Барлығы төлейсіз", "Всего заплатите", "You pay in total"), `${compact(result.total)} ₸`],
        ] as [string, string][])
      : []),
  ]

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <NumberField
            label={tr("Пәтер бағасы", "Цена квартиры", "Flat price")}
            description={here}
            value={typed.price ?? price}
            onChange={(value) => loanStore.set({ price: value })}
            money
            unit="₸"
            slider={PRICE}
          />
          {flats.length ? (
            <div className="flex flex-wrap gap-2">
              {flats.map((flat) => {
                const start = Math.round(flat.least * flat.perMetre)
                return (
                  <Button
                    key={flat.rooms}
                    variant="outline"
                    className="h-11"
                    aria-pressed={price === start}
                    onClick={() => loanStore.set({ price: start })}
                  >
                    {tr(`${flat.rooms} бөлме`, `${flat.rooms}-комн.`, `${flat.rooms}-room`)}
                    <span className="text-muted-foreground tabular-nums">
                      {tr(`${compact(start)} ₸ бастап`, `от ${compact(start)} ₸`, `from ${compact(start)} ₸`)}
                    </span>
                  </Button>
                )
              })}
            </div>
          ) : null}
        </div>
        <NumberField
          label={tr("Бастапқы жарна", "Первый взнос", "Deposit")}
          description={tr(
            `Бағаның ${percent(own)}%. Бұл бағдарламада кемінде ${money(least)}.`,
            `${percent(own)}% от цены. По этой программе минимум ${money(least)}.`,
            `${percent(own)}% of the price. This programme takes at least ${money(least)}.`
          )}
          error={
            short
              ? tr(
                  `Жетпейді, есеп ${money(least)} жарнамен жасалды.`,
                  `Этого мало, посчитано со взносом ${money(least)}.`,
                  `Not enough; worked out with ${money(least)}.`
                )
              : undefined
          }
          value={typed.own ?? least}
          onChange={(value) => loanStore.set({ own: value })}
          money
          unit="₸"
          slider={{ min: Math.min(least, price), max: Math.max(price, least + 100_000), step: 100_000 }}
        />
        <NumberField
          label={tr("Мерзімі", "Срок", "Term")}
          description={tr(
            `${loan.years[0]} жылдан ${loan.years[1]} жылға дейін.`,
            `От ${loan.years[0]} до ${loan.years[1]} лет.`,
            `From ${loan.years[0]} to ${loan.years[1]} years.`
          )}
          value={typed.years === null ? loan.usual : Number.isFinite(typed.years) ? typed.years : NaN}
          onChange={(value) => loanStore.set({ years: value })}
          unit={tr("жыл", "лет", "years")}
          slider={{ min: loan.years[0], max: loan.years[1], step: 1 }}
        />
        <div className="flex flex-col gap-2">
          <FieldTitle id="loan-programme">{tr("GBG бағдарламасы", "Программа GBG", "GBG programme")}</FieldTitle>
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            className="grid w-full grid-cols-1 min-[420px]:grid-cols-2"
            value={kind}
            onValueChange={(next) => next && loanStore.set({ kind: next as Kind, own: null, years: null })}
            aria-labelledby="loan-programme"
          >
            {kinds.map((item) => {
              const start = `${compact(upTo(work({ price, own: 0, years: 15, kind: item.kind, city }).needed, 100_000))} ₸`
              return (
                <ToggleGroupItem
                  key={item.kind}
                  value={item.kind}
                  className="h-full min-h-11 w-full flex-col items-start justify-start gap-0 rounded-3xl px-5 py-3 text-left whitespace-normal"
                >
                  <span className="text-xl font-bold tabular-nums">{loanOf(item.kind).rate}%</span>
                  <span className="text-sm font-normal">{tr(...item.name)}</span>
                  <span className="pt-1 text-sm font-semibold tabular-nums">
                    {tr(`жарна ${start} бастап`, `взнос от ${start}`, `deposit from ${start}`)}
                  </span>
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
          <p className="text-sm text-muted-foreground">{tr(...programme.who)}</p>
        </div>
      </div>

      <BrandCard className="justify-between self-start lg:sticky lg:top-24">
        <div className="flex flex-col gap-4" aria-live="polite">
          <div className="flex flex-col gap-1">
            <p className="text-brand-muted">{tr("Айлық төлем", "Платёж в месяц", "Monthly payment")}</p>
            <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{rounded(result.first)}</p>
            <p className="text-brand-muted">
              {credit > 0
                ? tr(`алғашқы ${firstYears} жыл`, `первые ${yearsText(firstYears)}`, `for the first ${yearsText(firstYears)}`)
                : tr("несие керек емес", "кредит не нужен", "no loan needed")}
            </p>
          </div>
          {credit > 0 ? (
            <p className="text-lg">
              {tr(
                `Кейін ${laterYears} жыл бойы айына ${rounded(result.second)}.`,
                `Потом ещё ${yearsText(laterYears)} по ${rounded(result.second)} в месяц.`,
                `Then ${rounded(result.second)} a month for ${yearsText(laterYears)} more.`
              )}
            </p>
          ) : null}
        </div>
        <dl className="flex flex-col gap-2">
          {facts.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="text-brand-muted">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {loan.open ? (
          <p className="text-sm text-brand-muted">
            {tr(
              "Банк пен GBG қосатын 20%-ды кім қайтаратыны GBG сайтында жазылмаған, сондықтан артық төлемді көрсетпейміз. Оны GBG-ден сұраңыз.",
              "На сайте GBG не написано, кто возвращает 20%, которые добавляют банк и GBG, поэтому переплату не показываем. Уточните это у GBG.",
              "GBG’s website does not say who repays the 20% added by the bank and GBG, so no overpayment is shown. Ask GBG about it."
            )}
          </p>
        ) : null}
        <LeadDialog kind="flat" project={name} rooms={flats.length ? flats.map((flat) => flat.rooms) : undefined}>
          <Button variant="secondary" className="h-12 self-start">
            {tr("Өтінім қалдыру", "Оставить заявку", "Leave a request")}
          </Button>
        </LeadDialog>
      </BrandCard>
    </div>
  )
}
