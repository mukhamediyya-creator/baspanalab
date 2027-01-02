import { ExternalLinkIcon, MapPinIcon } from "@/components/icons"
import { lazy, Suspense, useMemo } from "react"
import { Navigate, useNavigate, useParams } from "react-router"
import { useHub, type HubProject } from "@/components/hub/catalog"
import { ProjectList } from "@/components/hub/project-list"
import { Promoted } from "@/components/hub/promoted"
import { viewStore } from "@/components/map/catalog"
import { StatusBadge, useMapText } from "@/components/map/text"
import { CompanyLogo } from "@/components/shared/company"
import { BrandCard } from "@/components/shared/brand-card"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { mortgage } from "@/core/finance.js"
import { developerPage, hasOwnPage, isPromoted, pageOf, promotedNear, similarTo } from "@/core/hub.js"
import { mortgageStore, usableTerms } from "@/lib/calc"
import { cn } from "@/lib/utils"
import NotFound from "@/pages/not-found"

const MiniMap = lazy(() => import("@/components/map/mini-map"))

type Near = { project: HubProject; km: number }

function Development({ project, projects, collectedAt }: { project: HubProject; projects: HubProject[]; collectedAt: string }) {
  const text = useMapText()
  const { tr, number, money, m } = text
  const navigate = useNavigate()
  const promoted = promotedNear(project, projects) as Near | null
  // GBG has its own labelled place above this list, so it is not repeated inside.
  const similar = similarTo(
    project,
    projects.filter((other) => !isPromoted(other))
  ) as Near[]
  const kilometres = (km: number) => tr(`${number(km, 1)} км жерде`, `в ${number(km, 1)} км`, `${number(km, 1)} km away`)
  const link = project.site ?? project.source
  const facts: [string, string | null][] = [
    [m("address"), project.address],
    [m("district"), project.district ? text.district(project.district) : null],
    [m("housingClass"), text.housingClass(project)],
    [m("finishing"), text.finishes(project.finishes)],
    [m("plannedCompletion"), text.completion(project) ?? tr("Мерзімі жарияланбаған", "Срок не опубликован", "Not published")],
  ]
  const area = (least: number | null, most: number | null) =>
    least === null
      ? tr("белгісіз", "не указана", "not stated")
      : most && most > least
        ? `${number(least, 1)} – ${number(most, 1)} m²`
        : `${number(least, 1)} m²`
  const openMap = () => {
    viewStore.set({ selected: project.id, center: project.coordinates, zoom: 15 })
    void navigate("/astana-map")
  }
  const around = useMemo(() => {
    const near = (similarTo(project, projects, 8) as Near[]).map((row) => row.project)
    return [...near, ...projects.filter((other) => isPromoted(other) && !near.includes(other))]
  }, [project, projects])
  const terms = usableTerms(mortgageStore.use())
  const priced = project.units.some(([, price]) => price)
  const monthly = (price: number) => Math.round(mortgage({ price, ...terms }).payment / 1000) * 1000
  return (
    <Page>
      <PageHeader
        back={{ to: developerPage(project.developer), label: project.developer }}
        title={project.name}
        description={[tr("Астана", "Астана", "Astana"), project.address].filter(Boolean).join(", ")}
      />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <BrandCard className="self-start">
          <div className="flex items-center gap-3">
            <CompanyLogo name={project.developer} />
            <span className="font-medium">{project.developer}</span>
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {project.price ? text.from(project.price) : m("cmpPriceUnknown")}
            </p>
            <p className="text-brand-muted">
              {project.price && project.priceDay
                ? `${m("saleAsOf")}: ${text.day(project.priceDay)}`
                : tr("Бағасын компаниядан сұраңыз.", "Цену уточняйте у застройщика.", "Ask the developer for the price.")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {link ? (
              <Button asChild variant="secondary" className="h-12">
                <a href={link} target="_blank" rel="noopener noreferrer">
                  {project.site ? tr("Компания сайты", "Сайт застройщика", "Developer website") : m("offerSource")}
                  <ExternalLinkIcon data-icon="inline-end" />
                </a>
              </Button>
            ) : null}
            {project.price ? (
              <Button
                variant="secondary"
                className="h-12"
                onClick={() => {
                  mortgageStore.set({ price: project.price! })
                  void navigate("/budget")
                }}
              >
                {tr("Айлық төлемді есептеу", "Рассчитать платёж", "Work out the payment")}
              </Button>
            ) : null}
          </div>
        </BrandCard>
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={project.status} />
            <Badge variant="outline" className="h-6">
              {m("primaryOnly")}
            </Badge>
          </div>
          <dl className="flex flex-col divide-y">
            {facts.map(([label, value]) =>
              value ? (
                <div key={label} className="grid grid-cols-[9rem_minmax(0,1fr)] gap-4 py-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium wrap-break-word">{value}</dd>
                </div>
              ) : null
            )}
          </dl>
        </div>
      </div>

      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-14 pt-14",
          project.units.length && project.coordinates && "lg:grid-cols-2"
        )}
      >
        {project.units.length ? (
          <section>
            <SectionTitle title={tr("Қандай пәтерлер бар", "Какие квартиры есть", "Which flats there are")} />
            <Table className="text-base">
              <TableHeader>
                <TableRow>
                  <TableHead>{tr("Бөлме", "Комнат", "Rooms")}</TableHead>
                  <TableHead>{tr("Ауданы", "Площадь", "Area")}</TableHead>
                  <TableHead className="text-right">{tr("Ең төмен баға", "Цена от", "Price from")}</TableHead>
                  {priced ? <TableHead className="text-right max-sm:hidden">{tr("Айына", "В месяц", "A month")}</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {project.units.map(([rooms, price, least, most]) => (
                  <TableRow key={rooms}>
                    <TableCell className="font-semibold tabular-nums">{rooms}</TableCell>
                    <TableCell className="tabular-nums">{area(least, most)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {price ? money(price) : tr("Сұрау бойынша", "По запросу", "On request")}
                    </TableCell>
                    {priced ? (
                      <TableCell className="text-right tabular-nums max-sm:hidden">{price ? money(monthly(price)) : ""}</TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {priced ? (
              <p className="pt-4 text-sm text-muted-foreground max-sm:hidden">
                {tr(
                  `Айлық төлем шамамен: ${number(terms.rate, 2)}% жылдық, ${text.years(terms.years)}, ${number(terms.down, 1)}% жарна.`,
                  `Платёж примерный: ${number(terms.rate, 2)}% годовых, ${text.years(terms.years)}, взнос ${number(terms.down, 1)}%.`,
                  `The payment is approximate: ${number(terms.rate, 2)}% a year, ${text.years(terms.years)}, ${number(terms.down, 1)}% down.`
                )}
              </p>
            ) : null}
          </section>
        ) : null}
        {project.coordinates ? (
          <section className="flex flex-col">
            <SectionTitle title={tr("Қай жерде орналасқан", "Где находится", "Where it is")}>
              <Button variant="outline" className="h-11" onClick={openMap}>
                <MapPinIcon data-icon="inline-start" />
                {tr("Үлкен картада", "На большой карте", "On the big map")}
              </Button>
            </SectionTitle>
            <Suspense fallback={<Skeleton className="h-80 lg:min-h-96" />}>
              <MiniMap project={project} others={around} />
            </Suspense>
          </section>
        ) : null}
      </div>

      {promoted ? (
        <div className="pt-14">
          <Promoted project={promoted.project} reason={kilometres(promoted.km)} />
        </div>
      ) : null}
      {similar.length ? (
        <section className="pt-14">
          <SectionTitle
            title={tr("Маңындағы ұқсас кешендер", "Похожие ЖК рядом", "Similar developments nearby")}
            description={tr(
              "6 км ішіндегі, класы мен қашықтығы бойынша ең жақындары.",
              "Ближайшие в пределах 6 км по расстоянию и классу.",
              "The closest within 6 km by distance and class."
            )}
          />
          <ProjectList rows={similar.map((row) => ({ project: row.project, note: kilometres(row.km) }))} />
        </section>
      ) : null}

      <p className="max-w-3xl pt-12 text-sm text-muted-foreground">
        {tr(
          `Мәліметтер ашық дереккөздерден ${text.date(collectedAt)} алынған. Бұл компанияның ресми беті емес. Баға мен бос пәтерді сатып алар алдында компаниядан растаңыз.`,
          `Сведения взяты из открытых источников ${text.date(collectedAt)}. Это не официальная страница застройщика. Перед покупкой уточните цену и наличие у компании.`,
          `The details come from public sources on ${text.date(collectedAt)}. This is not the developer’s official page. Confirm price and availability with the company before buying.`
        )}{" "}
        {project.source ? (
          <a href={project.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
            {m("offerSource")}
          </a>
        ) : null}
      </p>
    </Page>
  )
}

export default function DevelopmentPage() {
  const { slug = "" } = useParams()
  const { data, failed, retry } = useHub()
  if (!data) return <Page>{failed ? <LoadError onRetry={() => void retry()} /> : <Skeleton className="h-[60dvh] rounded-4xl" />}</Page>
  const project = data.projects.find((item) => item.slug === slug)
  if (!project) return <NotFound />
  if (hasOwnPage(project)) return <Navigate to={pageOf(project)} replace />
  return <Development key={project.id} project={project} projects={data.projects} collectedAt={data.collectedAt} />
}
