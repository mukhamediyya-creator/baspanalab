import { ChevronRightIcon, SearchIcon } from "@/components/icons"
import { useMemo, useState } from "react"
import { Link } from "react-router"
import { useHub, type HubProject } from "@/components/hub/catalog"
import { ownFor, Promoted } from "@/components/hub/promoted"
import { useMapText } from "@/components/map/text"
import { CompanyLogo } from "@/components/shared/company"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { developerPage, PROMOTED, slugify } from "@/core/hub.js"

type Developer = { name: string; projects: HubProject[]; price: number | null }
function group(projects: HubProject[]): Developer[] {
  const map = new Map<string, HubProject[]>()
  for (const project of projects) map.set(project.developer, [...(map.get(project.developer) ?? []), project])
  return [...map]
    .map(([name, list]) => {
      const prices = list.flatMap((project) => (project.price ? [project.price] : []))
      return { name, projects: list, price: prices.length ? Math.min(...prices) : null }
    })
    .sort(
      (a, b) =>
        Number(b.name === PROMOTED) - Number(a.name === PROMOTED) ||
        b.projects.length - a.projects.length ||
        a.name.localeCompare(b.name, "ru")
    )
}

/** Every company that sells new flats in Astana: GBG, then by the number of developments. */
export default function Developers() {
  const text = useMapText()
  const { tr, number } = text
  const { data, failed, retry } = useHub()
  const [query, setQuery] = useState("")
  const developers = useMemo(() => group(data?.projects ?? []), [data])
  // Typed in any alphabet: "сенсата" finds Sensata.
  const wanted = query.trim() ? slugify(query) : ""
  const found = developers.filter(
    ({ name, projects }) => !wanted || slugify(name).includes(wanted) || projects.some((project) => slugify(project.name).includes(wanted))
  )
  const promoted = data ? ownFor(data.projects, "/developers") : undefined
  return (
    <Page>
      <PageHeader
        title={tr("Астананың құрылыс компаниялары", "Застройщики Астаны", "Developers in Astana")}
        description={
          data
            ? tr(
                `${developers.length} компания, сатылымда ${number(data.projects.length)} кешен. Компанияны ашып, барлық үйін көріңіз.`,
                `Компаний: ${developers.length}, комплексов в продаже: ${number(data.projects.length)}. Откройте компанию и посмотрите все её дома.`,
                `${developers.length} companies, ${number(data.projects.length)} developments on sale. Open a company to see all of its homes.`
              )
            : null
        }
      />
      {data ? (
        <>
          {promoted ? <Promoted project={promoted} /> : null}
          <InputGroup className="mt-10 h-12 max-w-xl">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              className="text-base!"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tr("Компания немесе кешен атауы", "Название компании или ЖК", "Company or development")}
              aria-label={tr("Компания немесе кешен атауы", "Название компании или ЖК", "Company or development")}
            />
          </InputGroup>
          <p className="sr-only" role="status">
            {tr(`Табылды: ${found.length}`, `Найдено: ${found.length}`, `Found: ${found.length}`)}
          </p>
          {found.length ? (
            <ul className="mt-4 grid grid-cols-1 gap-x-10 lg:grid-cols-2">
              {found.map(({ name, projects, price }) => (
                <li key={name} className="border-b">
                  <Link
                    to={developerPage(name)}
                    className="group flex min-h-20 items-center gap-4 py-4 outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    <CompanyLogo name={name} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-lg font-semibold">{name}</span>
                      <span className="text-muted-foreground">
                        {tr(`Кешен саны: ${projects.length}`, `Комплексов: ${projects.length}`, `Developments: ${projects.length}`)}
                        {price ? `, ${text.from(price)}` : ""}
                      </span>
                    </span>
                    <ChevronRightIcon className="ml-auto size-5 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-12 text-muted-foreground">
              {tr(
                "Мұндай атау табылмады. Басқаша жазып көріңіз.",
                "Такого названия нет. Попробуйте написать иначе.",
                "No such name. Try spelling it another way."
              )}
            </p>
          )}
          <div className="flex flex-col items-start gap-4 pt-12">
            <p className="max-w-2xl text-muted-foreground">
              {tr(
                `Мәліметтер ашық дереккөздерден ${text.date(data.collectedAt)} алынған, сондықтан тізім толық болмауы мүмкін.`,
                `Сведения взяты из открытых источников ${text.date(data.collectedAt)}, поэтому список может быть неполным.`,
                `The details come from public sources on ${text.date(data.collectedAt)}, so the list may be incomplete.`
              )}
            </p>
            <Button asChild variant="secondary" className="h-11">
              <Link to="/for-developers">{tr("Кешеніңізді қосу", "Разместить ваш ЖК", "List your development")}</Link>
            </Button>
          </div>
        </>
      ) : failed ? (
        <LoadError onRetry={() => void retry()} />
      ) : (
        <Skeleton className="h-[60dvh] rounded-4xl" />
      )}
    </Page>
  )
}
