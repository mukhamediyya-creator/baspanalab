import type { CSSProperties, ReactNode } from "react"
import { Link } from "react-router"
import { coverOf } from "@/components/gbg/renders"
import { CityMap } from "@/components/home/city-map"
import { useOwnHomes } from "@/components/home/own-homes"
import { House, Snow } from "@/components/home/winter-house"
import { useMapText } from "@/components/map/text"
import { Sun } from "@/components/shared/sun"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { deposits } from "@/core/deposits.js"
import { savings } from "@/core/finance.js"
import { pageOf } from "@/core/hub.js"
import { SITE_FACTS } from "@/core/site-facts.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** One real answer of the site on a card. The whole card opens the page that gives it. */
function Card({
  to,
  className,
  order,
  from,
  children,
}: {
  to: string
  className?: string
  order: number
  from: string
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      style={{ "--k": order, "--from": from } as CSSProperties}
      className={cn(
        "dealt block rounded-xl bg-card text-left shadow-lift outline-none hover:bg-field focus-visible:ring-3 focus-visible:ring-ring",
        className
      )}
    >
      {children}
    </Link>
  )
}

function HomeRow({ slug, name, place, children }: { slug: string; name: string; place: string; children: ReactNode }) {
  return (
    <span className="flex items-center gap-3 border-t py-2.5">
      <img src={coverOf(slug)?.small} alt="" width="52" height="52" className="size-13 rounded-lg object-cover" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lg leading-tight font-bold">{name}</span>
        <span className="truncate text-sm text-muted-foreground">{place}</span>
      </span>
      <span className="text-right leading-tight">{children}</span>
    </span>
  )
}

const PLAN = { monthly: 100_000, years: 5 }
/** What saving every month comes to on the deposit with the highest rate. */
function SavingsCard() {
  const { tr, money, number, years, translate } = useI18n()
  const best = deposits.filter((deposit) => !deposit.premium).reduce((top, deposit) => (deposit.rate > top.rate ? deposit : top))
  const { balance, rows } = savings({ ...PLAN, rate: best.rate, initial: 0 }) as {
    balance: number
    rows: { year: number; balance: number; contributed: number }[]
  }
  const point = (year: number, value: number) => `${(year / PLAN.years) * 240} ${74 - (value / balance) * 68}`
  const line = (key: "balance" | "contributed") => rows.map((row) => point(row.year, row[key])).join("L")
  return (
    <>
      <div className="flex flex-col px-4 pt-4">
        <span className="text-sm text-muted-foreground">
          {tr(
            `Айына ${money(PLAN.monthly)} жинасаңыз`,
            `Если откладывать ${money(PLAN.monthly)} в месяц`,
            `Saving ${money(PLAN.monthly)} a month`
          )}
        </span>
        <span className="text-xl font-bold tabular-nums">{money(balance)}</span>
      </div>
      <svg viewBox="0 0 240 76" preserveAspectRatio="none" className="mt-2 h-20 w-full" aria-hidden focusable="false">
        <path d={`M${line("balance")}L240 76L0 76Z`} fill="var(--lime)" fillOpacity="0.55" />
        <path d={`M${line("contributed")}`} fill="none" stroke="var(--chart-4)" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={`M${line("balance")}`} fill="none" stroke="var(--chart-1)" strokeWidth="2.5" />
      </svg>
      <span className="block px-4 pt-2 pb-3.5 text-xs text-muted-foreground">
        {`${translate(best.bank)}, ${years(PLAN.years)}, ${number(best.rate, 2)}%`}
      </span>
    </>
  )
}

/** The first screen: the promise, two ways to start, and the house among real answers of the site. */
export function Hero() {
  const { tr, money, compact, years } = useI18n()
  const text = useMapText()
  const { homes, loan, failed } = useOwnHomes()
  return (
    <section id="sky" className="relative isolate px-2 pt-2 sm:px-3 sm:pt-3 min-[85rem]:-mt-19">
      <div className="sky absolute inset-x-2 inset-y-2 -z-10 overflow-hidden rounded-t-3xl sm:inset-x-3 sm:top-3 sm:rounded-t-4xl">
        <Sun className="absolute bottom-[-14rem] left-1/2 w-[62rem] max-w-none -translate-x-1/2 mask-[linear-gradient(transparent_14%,black_42%)] opacity-55 max-lg:top-64 max-lg:bottom-auto max-lg:w-[44rem]" />
        <Snow />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-background to-transparent" />
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6 px-4 pt-12 text-center sm:pt-16 min-[85rem]:pt-36">
        <h1 className="text-5xl leading-none sm:text-6xl lg:text-7xl">
          {tr("Әрбір қазақ үй алуға лайықты", "Каждый казах достоин своего дома", "Every Kazakh deserves a home")}
        </h1>
        <p className="max-w-2xl text-lg sm:text-xl">
          {tr(
            "Астананың жаңа үйлері, ипотека мен жинақ бір сайтта. Өзіңізге қайсысы келетінін түсінікті есеппен көресіз.",
            "Новостройки Астаны, ипотека и накопления на одном сайте. Понятный расчёт покажет, что подходит именно вам.",
            "New homes in Astana, mortgages and savings on one site. Clear calculations show what fits you."
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="h-14 px-7 text-lg">
            <Link to="/homes">{tr("Үйлерді көру", "Посмотреть дома", "See the homes")}</Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="h-14 bg-card px-7 text-lg hover:bg-field">
            <Link to="/budget">{tr("Ипотеканы есептеу", "Рассчитать ипотеку", "Calculate a mortgage")}</Link>
          </Button>
        </div>
      </div>

      <div className="relative mx-auto mt-2 grid max-w-6xl grid-cols-2 gap-3 px-2 pb-8 sm:px-3 lg:mt-0 lg:block lg:h-[33rem] lg:pb-0">
        <div className="col-span-2 lg:absolute lg:inset-x-0 lg:top-0">
          <House />
        </div>

        <Card
          to="/gbg"
          order={1}
          from="8rem"
          className="p-4 max-lg:relative max-lg:z-10 max-lg:col-span-2 max-lg:-mt-16 lg:absolute lg:top-6 lg:left-3 lg:w-[21rem]"
        >
          <span className="block pb-2 font-semibold">{tr("GBG үйлері сатылымда", "Дома GBG в продаже", "GBG homes on sale")}</span>
          {homes.length ? (
            <>
              {homes.map((home) => (
                <HomeRow
                  key={home.id}
                  slug={pageOf(home).replace("/gbg/", "")}
                  name={home.name}
                  place={`${tr("Астана", "Астана", "Astana")}, ${text.district(home.district)}`}
                >
                  <span className="block font-bold tabular-nums">{compact(home.units[0][1]!)} ₸</span>
                  <span className="text-xs text-muted-foreground">{tr("бастап", "цена от", "from")}</span>
                </HomeRow>
              ))}
              {/* GBG has not published its prices yet, so the row says to ask. */}
              <HomeRow slug="murager" name="MURAGER" place={tr("Алматы, Алатау", "Алматы, Алатауский", "Almaty, Alatau")}>
                <span className="block max-w-20 text-sm font-semibold">{tr("Бағасын сұраңыз", "Цена по запросу", "Price on request")}</span>
              </HomeRow>
            </>
          ) : failed ? null : (
            <Skeleton className="h-52" />
          )}
          <span className="block border-t pt-3 text-sm text-muted-foreground">
            {tr(
              `Астанада барлығы ${SITE_FACTS.developers} компанияның ${SITE_FACTS.developments} кешені бар`,
              `Всего в Астане ${SITE_FACTS.developments} комплекса от ${SITE_FACTS.developers} застройщиков`,
              `${SITE_FACTS.developments} developments by ${SITE_FACTS.developers} developers in Astana`
            )}
          </span>
        </Card>

        <Card
          to="/astana-map"
          order={2}
          from="5rem"
          className="flex items-center gap-3 p-3 max-lg:flex-col max-lg:items-start lg:absolute lg:top-[23.5rem] lg:left-24 lg:w-[16.5rem] lg:-rotate-3"
        >
          <CityMap small className="h-16 w-24 shrink-0 max-lg:h-28 max-lg:w-full" />
          <span className="leading-snug font-semibold">
            {tr("Бәрі Астана картасында тұр", "Все они на карте Астаны", "All of them on the Astana map")}
          </span>
        </Card>

        <Card to="/savings" order={3} from="-5rem" className="overflow-hidden lg:absolute lg:top-4 lg:right-6 lg:w-[16rem] lg:rotate-6">
          <SavingsCard />
        </Card>

        <Card
          to={loan ? pageOf(loan.home) : "/gbg"}
          order={4}
          from="-8rem"
          className="p-4 max-lg:col-span-2 lg:absolute lg:top-[15.5rem] lg:right-16 lg:w-[20rem]"
        >
          {loan ? (
            <>
              <span className="flex items-start justify-between gap-3">
                <span className="leading-snug font-semibold">
                  {tr(`${loan.home.name}, 1 бөлмелі пәтер`, `${loan.home.name}, 1-комнатная`, `${loan.home.name}, 1-room flat`)}
                </span>
                <span className="text-sm text-muted-foreground">{tr("Наурыз", "Наурыз", "Nauryz")}</span>
              </span>
              <span className="mt-1 block text-3xl font-bold tracking-tight tabular-nums">
                {money(loan.first)}
                <span className="pl-2 text-base font-medium tracking-normal text-muted-foreground">
                  {tr("айына", "в месяц", "a month")}
                </span>
              </span>
              <span className="mt-3 block border-t pt-3 text-sm text-muted-foreground">
                {tr(
                  `Алғашқы ${years(loan.firstYears)}, жарнасы ${compact(loan.own)} ₸. Кейін айына ${money(loan.second)}.`,
                  `Первые ${years(loan.firstYears)}, взнос ${compact(loan.own)} ₸. Дальше ${money(loan.second)} в месяц.`,
                  `For the first ${years(loan.firstYears)} with ${compact(loan.own)} ₸ down. Then ${money(loan.second)} a month.`
                )}
              </span>
            </>
          ) : failed ? (
            <span className="font-semibold">{tr("GBG үйлерін көру", "Посмотреть дома GBG", "See GBG homes")}</span>
          ) : (
            <Skeleton className="h-28" />
          )}
        </Card>
      </div>
    </section>
  )
}
