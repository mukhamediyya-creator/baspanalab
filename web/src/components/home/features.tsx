import type { ReactNode } from "react"
import { Link } from "react-router"
import { useOwnHomes } from "@/components/home/own-homes"
import { CompanyLogo } from "@/components/shared/company"
import { Skeleton } from "@/components/ui/skeleton"
import { pageOf } from "@/core/hub.js"
import { SITE_FACTS } from "@/core/site-facts.js"
import { useContent, useRules } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** A tool of the site with a piece of its own data in it. The whole tile opens the tool. */
function Tile({
  to,
  title,
  text,
  className,
  children,
}: {
  to: string
  title: string
  text: string
  className?: string
  children?: ReactNode
}) {
  return (
    <Link
      to={to}
      className={cn(
        "group flex flex-col gap-6 rounded-2xl bg-card p-6 shadow-lift outline-none hover:bg-field focus-visible:ring-3 focus-visible:ring-ring sm:p-7",
        className
      )}
    >
      <span className="flex flex-col gap-2">
        <span className="text-2xl leading-tight font-bold tracking-tight text-balance group-hover:text-primary">{title}</span>
        <span className="text-muted-foreground">{text}</span>
      </span>
      {children}
    </Link>
  )
}

/** Half a ring cut into shares of one sum. */
function Gauge({ parts, children }: { parts: { value: number; color: string }[]; children: ReactNode }) {
  const sum = parts.reduce((all, part) => all + part.value, 0)
  const GAP = 0.9
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <svg viewBox="0 0 200 106" className="w-full" fill="none" strokeWidth="26" aria-hidden focusable="false">
        {parts.map(({ value, color }, index) => {
          const length = (value / sum) * 100
          const start = (parts.slice(0, index).reduce((all, part) => all + part.value, 0) / sum) * 100
          return (
            <path
              key={color}
              d="M17 100A83 83 0 0 1 183 100"
              pathLength="100"
              stroke={color}
              strokeDasharray={`${Math.max(0, length - GAP)} 200`}
              strokeDashoffset={-start}
            />
          )
        })}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center text-center leading-tight">{children}</div>
    </div>
  )
}

/** What the cheapest GBG flat comes to on "Nauryz": own money, the loan and the bank's part. */
function LoanTile({ className }: { className?: string }) {
  const { tr, money, compact, number, years } = useI18n()
  const { loan, failed } = useOwnHomes()
  if (failed) return null
  if (!loan) return <Skeleton className={cn("min-h-80 rounded-2xl", className)} />
  const parts = [
    { value: loan.own, color: "var(--chart-2)", label: tr("Өз ақшаңыз", "Ваши деньги", "Your own money") },
    { value: loan.credit, color: "var(--chart-1)", label: tr("Банк береді", "Даёт банк", "The bank lends") },
    { value: loan.overpaid ?? 0, color: "var(--chart-4)", label: tr("Банкке артық төлем", "Переплата банку", "Paid to the bank on top") },
  ]
  return (
    <Link
      to={pageOf(loan.home)}
      className={cn(
        "group grid items-center gap-x-10 gap-y-7 rounded-2xl bg-card p-6 shadow-lift outline-none hover:bg-field focus-visible:ring-3 focus-visible:ring-ring sm:p-8 md:grid-cols-2",
        className
      )}
    >
      <Gauge parts={parts}>
        <span className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl md:text-2xl xl:text-4xl">
          {compact(loan.total ?? 0)} ₸
        </span>
        <span className="text-sm text-muted-foreground">
          {tr(`${years(loan.years)} ішінде барлығы`, `всего за ${years(loan.years)}`, `in all over ${years(loan.years)}`)}
        </span>
      </Gauge>
      <span className="flex flex-col gap-5">
        <span className="flex flex-col gap-2">
          <span className="text-2xl leading-tight font-bold tracking-tight text-balance group-hover:text-primary">
            {tr("Толық бағасын алдын ала көресіз", "Полную цену видно заранее", "The full price, known in advance")}
          </span>
          <span className="text-muted-foreground">
            {tr(
              `GBG-дің ${loan.home.name} үйіндегі ${money(loan.price)} тұратын пәтер, «Наурыз» бағдарламасы, жылына ${number(loan.rate, 1)}%.`,
              `Квартира за ${money(loan.price)} в доме ${loan.home.name} от GBG, программа «Наурыз», ${number(loan.rate, 1)}% годовых.`,
              `A ${money(loan.price)} flat in ${loan.home.name} by GBG on the Nauryz programme, ${number(loan.rate, 1)}% a year.`
            )}
          </span>
        </span>
        <span className="flex flex-col">
          {parts.map((part) => (
            <span key={part.color} className="flex items-center gap-3 border-t py-2.5">
              <span className="size-3 shrink-0 rounded-sm" style={{ background: part.color }} aria-hidden />
              <span>{part.label}</span>
              <span className="ml-auto font-bold tabular-nums">{money(part.value)}</span>
            </span>
          ))}
        </span>
      </span>
    </Link>
  )
}

/** New homes, price per m²: the five dearest cities. */
function CityPrices() {
  const { translate, money } = useI18n()
  const { data, failed } = useContent()
  if (failed) return null
  if (!data) return <Skeleton className="h-44" />
  const top = [...data.prices].sort((a, b) => b.new_price - a.new_price).slice(0, 5)
  return (
    <span className="mt-auto flex flex-col gap-2.5">
      {top.map(({ city, new_price }, index) => (
        <span key={city} className="flex flex-col gap-1">
          <span className="flex items-baseline justify-between gap-3 text-sm">
            <span>{translate(city)}</span>
            <span className="font-bold tabular-nums">{money(new_price)}</span>
          </span>
          <span className="h-2 rounded-sm bg-muted">
            <span
              className={cn("block h-full rounded-sm", index ? "bg-chart-2" : "bg-chart-1")}
              style={{ width: `${(new_price / top[0].new_price) * 100}%` }}
            />
          </span>
        </span>
      ))}
    </span>
  )
}

/** How we differ, shown by the tools themselves. */
export function Features() {
  const { tr, month } = useI18n()
  const { data: rules } = useRules()
  const { data: content } = useContent()
  const banks = [...new Set((rules?.programs ?? []).map((program) => program.bank))]
  const cities = content?.prices.length ?? 20
  return (
    <section className="grid gap-5 lg:grid-cols-12 lg:gap-6">
      <div className="flex flex-col gap-5 pb-4 lg:col-span-4 lg:pt-4 lg:pr-4">
        <h2 className="text-3xl leading-[1.08] sm:text-5xl lg:text-[clamp(1.75rem,2.5vw,2.3rem)]">
          {tr("Басқалардан айырмашылығымыз", "Чем мы отличаемся", "How we differ")}
        </h2>
        <p className="text-lg text-muted-foreground">
          {tr(
            "Компанияның сайтында тек өз үйлері, банктің сайтында тек өз ипотекасы бар. Мұнда бәрі қатар тұр, есебі де дайын.",
            "На сайте застройщика только его дома, на сайте банка только его ипотека. Здесь всё стоит рядом, и расчёт уже готов.",
            "A developer’s site has only its own homes, a bank’s site only its own mortgages. Here they stand side by side, already calculated."
          )}
        </p>
      </div>

      <Tile
        to="/matcher"
        className="lg:col-span-4"
        title={tr("Сізге сай ипотеканы табамыз", "Находим ипотеку под вас", "We find the mortgage for you")}
        text={tr(
          `${SITE_FACTS.programmes} бағдарламаны табысыңыз бен отбасыңызға тексереміз. Келмесе, неге келмейтінін жазамыз.`,
          `Проверяем ${SITE_FACTS.programmes} программ на ваш доход и семью. Если программа не подходит, пишем почему.`,
          `We check ${SITE_FACTS.programmes} programmes against your income and family. If one does not fit, we say why.`
        )}
      >
        {banks.length ? (
          <span className="mt-auto grid grid-cols-3 gap-2">
            {banks.map((bank) => (
              <CompanyLogo key={bank} name={bank} className="h-16 w-full rounded-lg p-3" />
            ))}
          </span>
        ) : (
          <Skeleton className="mt-auto h-34" />
        )}
      </Tile>

      <Tile
        to="/prices"
        className="lg:col-span-4"
        title={tr(`${cities} қаланың бағасын білесіз`, `Цены в ${cities} городах`, `Prices in ${cities} cities`)}
        text={tr(
          `Жаңа үйдің 1 m² бағасы${content ? `, ${month(content.pricesPeriod)}` : ""}. Ұлттық статистика бюросының дерегі.`,
          `Цена 1 m² в новостройках${content ? `, ${month(content.pricesPeriod)}` : ""}. Данные Бюро национальной статистики.`,
          `Price of 1 m² in new homes${content ? `, ${month(content.pricesPeriod)}` : ""}. Source: Bureau of National Statistics.`
        )}
      >
        <CityPrices />
      </Tile>

      <LoanTile className="lg:col-span-8" />

      <Link
        to="/rent"
        className="group flex flex-col justify-between gap-8 rounded-2xl bg-brand p-6 text-brand-foreground shadow-lift outline-none hover:bg-chosen focus-visible:ring-3 focus-visible:ring-ring sm:p-7 lg:col-span-4"
      >
        <span className="text-3xl leading-[1.08] font-bold tracking-tight text-balance sm:text-4xl">
          {tr("Жалдаған дұрыс па, алған дұрыс па?", "Снимать или покупать?", "Rent or buy?")}
        </span>
        <span className="text-lg text-brand-muted">
          {tr(
            "Екеуін бірдей мерзімге есептеп, соңында қолыңызда қанша қалатынын көрсетеміз.",
            "Посчитаем оба варианта на один срок и покажем, сколько у вас останется в итоге.",
            "We work out both over the same time and show what you are left with in the end."
          )}
        </span>
      </Link>
    </section>
  )
}
