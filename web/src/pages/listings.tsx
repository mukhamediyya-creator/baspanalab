import { InfoIcon, MapIcon, XIcon } from "@/components/icons"
import { useMemo } from "react"
import { Link, useSearchParams } from "react-router"
import { FilterPanel } from "@/components/listings/filter-panel"
import {
  ASTANA,
  clearFilters,
  filterListings,
  filterStore,
  isUseful,
  MURAGER,
  projectCity,
  type HousingType,
} from "@/components/listings/filters"
import { FlatList } from "@/components/listings/flat-list"
import { useHub } from "@/components/hub/catalog"
import { PromotedTop } from "@/components/hub/promoted"
import { LoadError } from "@/components/shared/load-error"
import { ProjectList } from "@/components/listings/project-list"
import { Page, PageHeader, SectionTitle } from "@/components/shared/page"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { useContent, type Content } from "@/lib/content"
import { useI18n } from "@/lib/i18n"

function NothingFound() {
  const { t, tr } = useI18n()
  const { city, rooms, maxPrice } = filterStore.use()
  const filtered = !!city || !!rooms || maxPrice !== null
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{t("noResults")}</EmptyTitle>
        <EmptyDescription>
          {filtered
            ? t("listingEmpty")
            : tr("Каталогта әзірге жазба жоқ.", "В каталоге пока нет записей.", "The catalogue has no records yet.")}
        </EmptyDescription>
      </EmptyHeader>
      {filtered ? (
        <EmptyContent>
          <Button className="h-11 px-4" onClick={clearFilters}>
            {tr("Сүзгілерді тазалау", "Очистить фильтры", "Clear filters")}
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

function Results({ data, type }: { data: Content; type: HousingType }) {
  const { t, tr, number } = useI18n()
  const filters = filterStore.use()
  const { data: hub } = useHub()
  const projects = useMemo(
    () => [MURAGER, ...data.projects.filter(isUseful)].filter((project) => !filters.city || projectCity(project) === filters.city),
    [data, filters.city]
  )
  const astana = !filters.city || filters.city === ASTANA ? (hub?.projects ?? []) : []
  const flats = useMemo(() => filterListings(data.listings ?? [], filters), [data, filters])
  const resale = flats.filter((row) => row.market === "resale")
  const unclassified = flats.filter((row) => row.market !== "new" && row.market !== "resale")
  const largest = Math.max(1, ...flats.map((row) => row.area))
  const isNew = type === "new"
  const count = isNew ? projects.length + astana.length : resale.length + unclassified.length
  const filtered = !!filters.city || (!isNew && (!!filters.rooms || filters.maxPrice !== null))

  return (
    <>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 pt-6">
        <p className="text-lg font-medium" role="status">
          {isNew
            ? tr(`Табылған кешендер: ${number(count)}`, `Найдено комплексов: ${number(count)}`, `Developments found: ${number(count)}`)
            : tr(`Табылған пәтерлер: ${number(count)}`, `Найдено квартир: ${number(count)}`, `Flats found: ${number(count)}`)}
        </p>
        <div className="flex flex-wrap gap-2">
          {filters.city === ASTANA && !isNew ? (
            <Button asChild variant="secondary" className="h-11 px-4">
              <Link to="/astana-map">
                <MapIcon data-icon="inline-start" />
                {tr("Астананың жаңа үйлері картада", "Новостройки Астаны на карте", "New Astana homes on a map")}
              </Link>
            </Button>
          ) : null}
          {filtered ? (
            <Button variant="ghost" className="h-11 px-4" onClick={clearFilters}>
              <XIcon data-icon="inline-start" />
              {tr("Сүзгілерді тазалау", "Очистить фильтры", "Clear filters")}
            </Button>
          ) : null}
        </div>
      </div>
      <Alert role="note" className="mt-4 mb-10">
        <InfoIcon aria-hidden />
        <AlertDescription>{t(isNew ? "catalogNote" : "listingSnapshotNote")}</AlertDescription>
      </Alert>

      {!count ? (
        <NothingFound />
      ) : isNew ? (
        <ProjectList projects={projects} astana={astana} />
      ) : (
        <div className="flex flex-col gap-14">
          {resale.length ? (
            <section>
              <SectionTitle
                title={t("housingResale")}
                description={tr(`Пәтер саны: ${resale.length}`, `Квартир: ${resale.length}`, `Flats: ${resale.length}`)}
              />
              <FlatList listings={resale} largest={largest} />
            </section>
          ) : null}
          {unclassified.length ? (
            <section>
              <SectionTitle
                title={tr(
                  "Нарық түрі нақтыланбаған пәтерлер",
                  "Квартиры без подтверждённого типа рынка",
                  "Flats with an unconfirmed market type"
                )}
                description={
                  resale.length ? t("housingUnclassifiedNote") : `${t("housingNoVerifiedResale")} ${t("housingUnclassifiedNote")}`
                }
              />
              <FlatList listings={unclassified} largest={largest} />
            </section>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {tr(
              "Суреттегі шаршылар пәтер ауданын бір масштабпен көрсетеді, бір тор 1 m². Пәтердің нақты пішіні басқаша.",
              "Квадраты на рисунках показывают площадь в одном масштабе, одна клетка равна 1 m². Настоящая форма квартиры другая.",
              "The squares show floor area on one scale, one cell is 1 m². The real shape of a flat is different."
            )}
          </p>
        </div>
      )}
    </>
  )
}

export default function Listings() {
  const { t, tr, lang, translate } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data, failed, retry } = useContent()
  const type: HousingType = params.get("type") === "resale" ? "resale" : "new"
  const cities = useMemo(
    () =>
      [
        ...new Set(
          type === "new"
            ? [ASTANA, projectCity(MURAGER), ...(data?.projects ?? []).filter(isUseful).map(projectCity)]
            : (data?.listings ?? []).map((row) => row.city)
        ),
      ].sort((a, b) => translate(a).localeCompare(translate(b), lang)),
    [data, lang, translate, type]
  )
  return (
    <Page>
      <PageHeader
        title={type === "new" ? tr("Жаңа тұрғын үй кешендері", "Новые жилые комплексы", "New developments") : t("housingResale")}
        tab={t("housingTitle")}
        description={t("housingIntro")}
      />
      {data ? (
        <>
          <FilterPanel
            type={type}
            onType={(next) => {
              // The two markets cover different cities.
              filterStore.set({ city: "" })
              setParams({ type: next })
            }}
            cities={cities}
          />
          <div className="pt-8">
            <PromotedTop />
          </div>
          <Results data={data} type={type} />
        </>
      ) : failed ? (
        <LoadError onRetry={() => void retry()} />
      ) : (
        <div className="flex flex-col gap-6" role="status" aria-label={t("loading")}>
          <Skeleton className="h-36 rounded-4xl" />
          <Skeleton className="h-8 w-60" />
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-28" />
          ))}
        </div>
      )}
    </Page>
  )
}
