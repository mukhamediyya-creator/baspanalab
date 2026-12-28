import { ChevronRightIcon } from "lucide-react"
import { useEffect } from "react"
import { Link } from "react-router"
import { AffordableFlat } from "@/components/home/affordable-flat"
import { astanaCatalogue, CityDots } from "@/components/home/city-map"
import { Hero } from "@/components/home/hero"
import { CompanyLogo } from "@/components/shared/company"
import { Page } from "@/components/shared/page"
import { COMPANIES, MARKET, TOOLS } from "@/components/shell/nav"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { deposits, DEPOSITS_CHECKED } from "@/core/deposits.js"
import { useContent, useRules } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

/** Russian needs three forms: 1 программа, 2 программы, 6 программ. */
const programmes = (count: number) =>
  count % 10 === 1 && count % 100 !== 11
    ? "программа"
    : count % 10 > 1 && count % 10 < 5 && (count % 100 < 10 || count % 100 > 20)
      ? "программы"
      : "программ"

function MatcherCard() {
  const { tr, translate } = useI18n()
  const { data } = useRules()
  const banks = new Map<string, number>()
  for (const program of data?.programs ?? []) banks.set(program.bank, (banks.get(program.bank) ?? 0) + 1)
  return (
    <Card className="lg:col-span-7">
      <CardHeader>
        <CardTitle className="text-xl">
          {tr("Қай ипотека сізге сәйкес келеді?", "Какая ипотека подходит вам?", "Which mortgage fits you?")}
        </CardTitle>
        <CardDescription>
          {tr(
            "Мына бағдарламаларды табысыңыз бен отбасы жағдайыңызға тексеріп, әрқайсысының себебін көрсетеміз.",
            "Проверим эти программы на ваш доход и семью и объясним каждый ответ.",
            "We check these programmes against your income and family and explain every answer."
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {banks.size ? (
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {[...banks].map(([bank, count]) => (
              <li key={bank} className="flex items-center gap-3 border-b py-3.5">
                <CompanyLogo name={bank} />
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium">{translate(bank)}</span>
                  <span className="text-sm text-muted-foreground">
                    {tr(`${count} бағдарлама`, `${count} ${programmes(count)}`, `${count} ${count === 1 ? "programme" : "programmes"}`)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Skeleton className="h-56" />
        )}
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full">
          <Link to="/matcher">{tr("Ипотеканы іріктеу", "Подобрать ипотеку", "Match a mortgage")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

function DepositsCard() {
  const { tr, number } = useI18n()
  return (
    <Card className="lg:col-span-5">
      <CardHeader>
        <CardTitle className="text-xl">{tr("Жарнаны қайда жинайсыз?", "Где копить на взнос?", "Where to save for the deposit?")}</CardTitle>
        <CardDescription>
          {tr(
            `Толықтыруға болатын депозиттер, ${DEPOSITS_CHECKED} тексерілді.`,
            `Депозиты с пополнением, проверено ${DEPOSITS_CHECKED}.`,
            `Deposits you can top up, checked ${DEPOSITS_CHECKED}.`
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="flex flex-col divide-y">
          {deposits.map((deposit) => (
            <li key={deposit.id} className="flex items-center gap-3 py-2.5">
              <CompanyLogo name={deposit.bank} size="sm" />
              <span className="min-w-0 truncate font-medium">{deposit.name}</span>
              <span className="ml-auto shrink-0 text-lg font-bold tabular-nums">{number(deposit.rate, 2)}%</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" className="w-full">
          <Link to="/savings">{tr("Қанша жиналатынын есептеу", "Рассчитать, сколько накопится", "See how much you would save")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

function PricesCard() {
  const { tr, number, translate, month } = useI18n()
  const { data } = useContent()
  const sorted = [...(data?.prices ?? [])].sort((a, b) => b.new_price - a.new_price)
  const shown = sorted.length > 6 ? [...sorted.slice(0, 3), ...sorted.slice(-3)] : sorted
  const top = sorted[0]?.new_price ?? 1
  return (
    <Card className="lg:col-span-5">
      <CardHeader>
        <CardTitle className="text-xl">
          {tr("Бір шаршы метр қай қалада қанша?", "Сколько стоит квадратный метр?", "What does a square metre cost?")}
        </CardTitle>
        <CardDescription>
          {data
            ? tr(
                `Ең қымбат және ең арзан үш қала, жаңа үй, ${month(data.pricesPeriod)}.`,
                `Три самых дорогих и три самых доступных города, новостройки, ${month(data.pricesPeriod)}.`,
                `The three dearest and three cheapest cities, new builds, ${month(data.pricesPeriod)}.`
              )
            : tr("Жүктелуде…", "Загрузка…", "Loading…")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {data ? (
          <ul className="flex flex-col gap-3.5">
            {shown.map((row) => (
              <li key={row.city} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5">
                <span className="font-medium">{translate(row.city)}</span>
                <span className="font-semibold tabular-nums">{number(row.new_price)} ₸</span>
                <span className="col-span-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(row.new_price / top) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Skeleton className="h-64" />
        )}
      </CardContent>
      <CardFooter>
        <Button asChild variant="secondary" className="w-full">
          <Link to="/prices">{tr("20 қаланы салыстыру", "Сравнить 20 городов", "Compare 20 cities")}</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}

function MapCard() {
  const { tr, number, date } = useI18n()
  return (
    <Link
      to="/astana-map"
      className="group relative isolate flex min-h-[28rem] flex-col justify-between overflow-hidden rounded-4xl bg-stage p-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-8 lg:col-span-7"
    >
      <CityDots className="absolute right-6 bottom-36 -z-10 h-[calc(100%-15rem)] w-[calc(100%-3rem)] sm:top-6 sm:bottom-auto sm:h-[calc(100%-7rem)]" />
      <div className="max-w-64">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {tr(
            `Астанада ${number(astanaCatalogue.total)} кешен сатылымда`,
            `${number(astanaCatalogue.total)} комплексов в продаже в Астане`,
            `${number(astanaCatalogue.total)} developments on sale in Astana`
          )}
        </h2>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-chart-1" aria-hidden />
            {tr("Дайын", "Построены", "Completed")}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-chart-2" aria-hidden />
            {tr("Салынып жатыр", "Строятся", "Under construction")}
          </li>
          <li className="text-muted-foreground">{date(astanaCatalogue.collectedAt)}</li>
        </ul>
        <span className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground group-hover:bg-primary/85">
          {tr("Картаны ашу", "Открыть карту", "Open the map")}
        </span>
      </div>
    </Link>
  )
}

export default function Home() {
  const { tr, pick } = useI18n()
  useEffect(() => {
    document.title = tr(
      "БаспанаLab: үй алуға арналған есептер",
      "БаспанаLab: расчёты для покупки жилья",
      "БаспанаLab: calculators for buying a home"
    )
  }, [tr])
  const rest = [TOOLS[3], MARKET[1], ...COMPANIES]
  return (
    <Page className="flex flex-col gap-16 lg:gap-24">
      <Hero />
      <AffordableFlat />
      <section
        className="grid gap-6 lg:grid-cols-12"
        aria-label={tr("Сайттың негізгі құралдары", "Основные инструменты сайта", "Main tools")}
      >
        <MatcherCard />
        <DepositsCard />
        <PricesCard />
        <MapCard />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="pb-2 text-2xl font-semibold tracking-tight">
          {tr("Тағы не істей аласыз", "Что ещё здесь есть", "What else you can do")}
        </h2>
        <ul className="flex flex-col divide-y border-y">
          {rest.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="flex min-h-20 items-center gap-4 py-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <item.icon className="size-6 shrink-0 text-primary" aria-hidden />
                <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-4">
                  <span className="text-lg font-semibold">{pick(item.label)}</span>
                  <span className="text-muted-foreground">{pick(item.hint)}</span>
                </span>
                <ChevronRightIcon className="ml-auto size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  )
}
