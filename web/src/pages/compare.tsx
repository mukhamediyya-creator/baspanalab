import { CheckIcon, ExternalLinkIcon, XIcon } from "@/components/icons"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { chooseHouse, flatStore, toggleFlat } from "@/components/company/compare-store"
import { BudgetFlats } from "@/components/company/budget-flats"
import { OwnChooser } from "@/components/company/own-chooser"
import { coverOf } from "@/components/gbg/renders"
import { useHub, type HubProject } from "@/components/hub/catalog"
import { LeadDialog } from "@/components/leads/lead-dialog"
import { useMapText } from "@/components/map/text"
import { Company, CompanyLogo } from "@/components/shared/company"
import { LoadError } from "@/components/shared/load-error"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { canCompare, COMPARE_LIMIT, flatsOf, isOwn, OTHERS, sideBySide, toggleChoice } from "@/core/compare.js"
import { mortgage } from "@/core/finance.js"
import { pageOf, PROMOTED } from "@/core/hub.js"
import { mortgageStore, usableTerms } from "@/lib/calc"
import { cn } from "@/lib/utils"

type Flat = { key: string; project: HubProject; rooms: number; price: number; least: number; most: number }
type House = { project: HubProject; flats: Flat[] }

/** The flats of one development as buttons: rooms, area and the lowest price. */
function Flats({ house, picked, shown }: { house: House; picked: string[]; shown: string[] }) {
  const text = useMapText()
  const { tr } = text
  const cover = isOwn(house.flats[0].key) ? coverOf(pageOf(house.project).replace("/gbg/", "")) : null
  const about = [
    text.housingClass(house.project),
    house.project.district ? text.districtLong(house.project.district) : null,
    house.project.status === "completed" ? text.statusShort("completed") : text.completion(house.project),
  ]
  return (
    <div
      role="group"
      aria-label={house.project.name}
      className="grid overflow-hidden rounded-xl bg-card ring-1 ring-border sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      {cover ? (
        <img src={cover.small} alt="" className="aspect-[16/9] size-full object-cover sm:aspect-auto" />
      ) : (
        <div className="grid min-h-24 place-items-center bg-stage">
          <CompanyLogo name={house.project.developer} size="lg" />
        </div>
      )}
      <div className="flex flex-col gap-4 p-5">
        <div>
          <h3 className="text-2xl font-bold tracking-tight">{house.project.name}</h3>
          <p className="text-muted-foreground">{about.filter(Boolean).join(", ")}</p>
        </div>
        <div className="flex flex-col gap-2">
          {house.flats.map((flat) => {
            const on = shown.includes(flat.key)
            // The flat of the development chosen below follows that choice.
            const joined = on && !picked.includes(flat.key)
            return (
              <Button
                key={flat.key}
                variant="outline"
                className={cn(
                  "h-auto min-h-12 justify-between gap-3 px-4 py-2 text-left text-base whitespace-normal",
                  on && "border-chosen bg-chosen text-chosen-foreground hover:bg-chosen hover:text-chosen-foreground",
                  joined && "disabled:opacity-100"
                )}
                aria-pressed={on}
                disabled={joined || toggleChoice(picked, flat.key) === picked}
                onClick={() => toggleFlat(flat.key)}
              >
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{tr(`${flat.rooms} бөлмелі`, `${flat.rooms}-комнатная`, `${flat.rooms}-room`)}</span>
                  <span className="font-normal tabular-nums">{text.from(flat.price)}</span>
                </span>
                {on ? <CheckIcon className="shrink-0" /> : null}
              </Button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Comparison({ flats, picked, collectedAt }: { flats: Flat[]; picked: string[]; collectedAt: string }) {
  const text = useMapText()
  const { tr, m, money, number } = text
  const base = flats[0]
  const terms = usableTerms(mortgageStore.use())
  const roomsOf = (rooms: number) => tr(`${rooms} бөлме`, `${rooms}‑комн.`, `${rooms}-room`)
  const muted = (value: string) => <span className="text-muted-foreground">{value}</span>
  function difference(flat: Flat) {
    if (flat === base) return muted(tr("Осымен салыстырамыз", "С ней сравниваем", "Compared against this"))
    // One room against three says nothing about who is dearer.
    if (flat.rooms !== base.rooms) return muted(tr("Бөлме саны әртүрлі", "Разное число комнат", "Different room count"))
    const gap = flat.price - base.price
    if (!gap) return tr("Бірдей", "Одинаково", "The same")
    return gap > 0
      ? tr(`${money(gap)} қымбат`, `Дороже на ${money(gap)}`, `${money(gap)} more`)
      : tr(`${money(-gap)} арзан`, `Дешевле на ${money(-gap)}`, `${money(-gap)} less`)
  }
  const rows: [string, (flat: Flat) => ReactNode, boolean?][] = [
    [tr("Ең төмен баға", "Цена от", "Price from"), (flat) => money(flat.price), true],
    [
      tr(
        `${base.project.name}, ${base.rooms} бөлмелі пәтермен айырмасы`,
        `Разница с ${base.project.name}, ${roomsOf(base.rooms)}`,
        `Against ${base.project.name}, ${roomsOf(base.rooms)}`
      ),
      difference,
      true,
    ],
    [
      tr(
        `Айына, ${number(terms.rate, 2)}% жылдық, ${text.years(terms.years)}, ${number(terms.down, 1)}% жарна`,
        `В месяц, ${number(terms.rate, 2)}% годовых, ${text.years(terms.years)}, взнос ${number(terms.down, 1)}%`,
        `A month at ${number(terms.rate, 2)}% a year, ${text.years(terms.years)}, ${number(terms.down, 1)}% down`
      ),
      (flat) => money(Math.round(mortgage({ price: flat.price, ...terms }).payment / 1000) * 1000),
    ],
    [
      tr("Ауданы", "Площадь", "Area"),
      ({ least, most }) => (most > least ? `${number(least, 1)} – ${number(most, 1)} m²` : `${number(least, 1)} m²`),
    ],
    [m("cmpDone"), ({ project }) => text.completion(project) ?? muted(m("cmpNoDate"))],
    [tr("Күйі", "Статус", "Status"), ({ project }) => text.statusShort(project.status)],
    [m("cmpFinish"), ({ project }) => text.finishes(project.finishes)],
    [m("cmpClass"), ({ project }) => text.housingClass(project)],
    [
      m("cmpDistrict"),
      ({ project }) => (project.district ? text.district(project.district) : muted(tr("көрсетілмеген", "не указан", "not stated"))),
    ],
    [m("address"), ({ project }) => project.address ?? muted(tr("көрсетілмеген", "не указан", "not stated"))],
    [tr("Баға күні", "Цена на дату", "Price as of"), ({ project }) => text.day(project.priceDay ?? collectedAt)],
  ]
  return (
    <div className="rounded-xl bg-card p-2 ring-1 ring-border sm:p-4">
      {/* The table scrolls sideways on a narrow screen; the row names stay put. */}
      <Table
        className="table-fixed text-sm [--col:7.4rem] [--label:5.5rem] sm:text-base sm:[--col:13rem] sm:[--label:10rem] [&_td]:px-2 [&_th]:px-2"
        style={{ minWidth: `calc(var(--label) + ${flats.length} * var(--col))` }}
      >
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="sticky left-0 z-10 w-(--label) bg-card">
              <span className="sr-only">{tr("Көрсеткіш", "Показатель", "Measure")}</span>
            </TableHead>
            {flats.map((flat) => {
              const cover = isOwn(flat.key) ? coverOf(pageOf(flat.project).replace("/gbg/", "")) : null
              const name = `${flat.project.name}, ${roomsOf(flat.rooms)}`
              return (
                <TableHead key={flat.key} className="h-auto py-3 align-top whitespace-normal">
                  <div className="flex flex-col gap-2">
                    {cover ? (
                      <img src={cover.small} alt="" className="aspect-[16/10] w-full rounded-lg bg-stage object-cover sm:aspect-[21/9]" />
                    ) : (
                      <div className="grid aspect-[16/10] w-full place-items-center rounded-lg bg-stage sm:aspect-[21/9]">
                        <CompanyLogo name={flat.project.developer} size="lg" className="max-sm:scale-60" />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-1 max-sm:flex-col">
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-normal text-muted-foreground">
                          {isOwn(flat.key) ? "GBG" : flat.project.developer}
                        </span>
                        <span className="text-base font-semibold break-words sm:text-lg">{flat.project.name}</span>
                        <span className="font-medium">{roomsOf(flat.rooms)}</span>
                      </span>
                      {picked.includes(flat.key) ? (
                        <Button
                          variant="ghost"
                          size="icon-lg"
                          className="size-11 shrink-0"
                          aria-label={tr(`Алып тастау: ${name}`, `Убрать: ${name}`, `Remove: ${name}`)}
                          onClick={() => toggleFlat(flat.key)}
                        >
                          <XIcon />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([label, value, strong]) => (
            <TableRow key={label}>
              <TableHead scope="row" className="sticky left-0 z-10 bg-card align-top text-sm whitespace-normal text-muted-foreground">
                <div className="py-3 break-words">{label}</div>
              </TableHead>
              {flats.map((flat) => (
                <TableCell
                  key={flat.key}
                  className={cn(
                    "py-4 align-top break-words whitespace-normal tabular-nums",
                    strong ? "font-semibold sm:text-lg" : "font-medium"
                  )}
                >
                  {value(flat)}
                </TableCell>
              ))}
            </TableRow>
          ))}
          <TableRow className="hover:bg-transparent">
            <TableHead scope="row" className="sticky left-0 z-10 bg-card">
              <span className="sr-only">{tr("Толығырақ", "Подробнее", "More")}</span>
            </TableHead>
            {flats.map((flat) => (
              <TableCell key={flat.key} className="py-4 align-top whitespace-normal">
                <div className="flex flex-col gap-2">
                  {isOwn(flat.key) ? (
                    <LeadDialog kind="flat" project={flat.project.name} rooms={flatRooms(flat)}>
                      <Button className="h-11 max-sm:px-3">{tr("Өтінім", "Заявка", "Request")}</Button>
                    </LeadDialog>
                  ) : null}
                  <Button asChild variant="outline" className="h-11 max-sm:px-3">
                    <Link to={pageOf(flat.project)}>
                      {tr("Толығырақ", "Подробнее", "Details")}
                      <span className="sr-only">: {flat.project.name}</span>
                    </Link>
                  </Button>
                  {flat.project.source ? (
                    <a
                      href={flat.project.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
                    >
                      {tr("Дереккөз", "Источник", "Source")}
                      <ExternalLinkIcon className="size-3.5 shrink-0" aria-hidden />
                      <span className="sr-only">: {flat.project.name}</span>
                    </a>
                  ) : null}
                </div>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
/** Before the table: two places to fill and what it will tell. */
function Places({ flat }: { flat?: Flat }) {
  const text = useMapText()
  const { tr } = text
  const place = "flex min-h-36 flex-col justify-center gap-1 rounded-xl p-6"
  const empty = (title: string, hint: string) => (
    <div className={cn(place, "border-2 border-dashed border-input")}>
      <p className="text-xl font-bold tracking-tight">{title}</p>
      <p className="text-muted-foreground">{hint}</p>
    </div>
  )
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {flat ? (
        <div className={cn(place, "bg-card ring-1 ring-border")}>
          <p className="text-xl font-bold tracking-tight">
            {flat.project.name}, {tr(`${flat.rooms} бөлме`, `${flat.rooms}-комн.`, `${flat.rooms}-room`)}
          </p>
          <p className="tabular-nums">{text.from(flat.price)}</p>
        </div>
      ) : (
        empty(
          tr("Бірінші пәтер", "Первая квартира", "First flat"),
          tr("Жоғарыдағы бағаны басыңыз.", "Нажмите на цену выше.", "Press a price above.")
        )
      )}
      {empty(
        tr("Екінші пәтер", "Вторая квартира", "Second flat"),
        tr("Сол үйден не басқа компаниядан таңдаңыз.", "Из того же дома или у другой компании.", "From the same home or another company.")
      )}
      <div className="flex flex-col justify-center gap-2 rounded-xl bg-secondary p-6 md:max-lg:col-span-2">
        <p className="font-bold">{tr("Кестеден не көресіз", "Что покажет таблица", "What the table shows")}</p>
        <p>
          {tr(
            "Қайсысы қанша теңгеге арзан, айына қанша төленеді, ауданы, қашан бітеді, класы, әрлеуі және мекенжайы.",
            "На сколько тенге дешевле, платёж в месяц, площадь, срок сдачи, класс, отделка и адрес.",
            "How much less one costs, the monthly payment, area, completion, class, finish and address."
          )}
        </p>
      </div>
    </div>
  )
}

const flatRooms = (flat: Flat) => flat.project.units.map(([rooms]) => rooms)

function Picker({ projects, collectedAt }: { projects: HubProject[]; collectedAt: string }) {
  const { tr, date } = useMapText()
  const { keys, house, company } = flatStore.use()
  const companies = [PROMOTED, ...OTHERS].map((name) => ({ name, houses: flatsOf(projects, name) as House[] }))
  const all = companies.flatMap((item) => item.houses).flatMap((house) => house.flats)
  const shown = sideBySide(keys, house) as string[]
  const flats = shown.flatMap((key) => all.find((flat) => flat.key === key) ?? [])
  const open = companies.find((item) => item.name === company) ?? companies[0]
  const other = keys.find((key) => !isOwn(key))
  const rooms = Number(other?.split(":")[1] ?? 1)
  const homes = companies[0].houses.map(({ project, flats: sizes }) => ({
    ...project,
    unit: tr(`${rooms} бөлмелі`, `${rooms}‑комнатная`, `${rooms}‑room`),
    price: sizes.find((flat) => flat.rooms === rooms)?.price ?? null,
  }))
  const chosen = shown.some(isOwn) ? shown.filter(isOwn).map((key) => key.split(":")[0]) : house ? [house] : []
  return (
    <>
      <BudgetFlats houses={companies.flatMap((item) => item.houses)} />

      <h2 className="pt-20 pb-6 text-3xl leading-tight sm:text-4xl">
        {tr("Пәтерлерді кестемен салыстыру", "Сравнить квартиры в таблице", "Compare flats in a table")}
      </h2>
      <div className="flex flex-col gap-6">
        <ToggleGroup
          type="single"
          variant="outline"
          size="lg"
          spacing={2}
          value={open.name}
          onValueChange={(next) => next && flatStore.set({ company: next })}
          aria-label={tr("Компания", "Компания", "Company")}
          className="flex-wrap"
        >
          {companies.map(({ name }) => (
            <ToggleGroupItem key={name} value={name} className="h-13 px-3">
              <Company name={name} label={name === PROMOTED ? "GBG" : name} />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="grid gap-6 lg:grid-cols-2">
          {open.houses.map((house) => (
            <Flats key={house.project.id} house={house} picked={keys} shown={shown} />
          ))}
        </div>
      </div>

      {other || house ? <OwnChooser homes={homes} chosen={chosen} onChoose={chooseHouse} className="pt-10" /> : null}

      <div className="flex flex-wrap items-center gap-3 pt-8 pb-4">
        <p role="status" className="text-sm text-muted-foreground tabular-nums">
          {tr(
            `Салыстыруда: ${shown.length} / ${COMPARE_LIMIT}`,
            `В сравнении: ${shown.length} из ${COMPARE_LIMIT}`,
            `In comparison: ${shown.length} of ${COMPARE_LIMIT}`
          )}
        </p>
        {keys.length || house ? (
          <Button variant="ghost" className="h-11" onClick={() => flatStore.set({ keys: [], house: null })}>
            {tr("Тазарту", "Очистить", "Clear")}
          </Button>
        ) : null}
      </div>

      {canCompare(shown) ? <Comparison flats={flats} picked={keys} collectedAt={collectedAt} /> : other ? null : <Places flat={flats[0]} />}

      <p className="max-w-3xl pt-6 text-sm text-muted-foreground">
        {tr(
          `Бұл компаниялардың нақты үйлері. Әр компаниядан 1, 2 және 3 бөлмелі пәтерінің бағасы жарияланған ең арзан екі кешені алынды (NAK-та ондай кешен біреу). Бағалар Korter.kz сайтынан, ${date(collectedAt)}. GBG бағасы: gbg.kz сайтындағы 1 m² бағасы ең кіші ауданға көбейтілген. Сол бөлме саны үшін ең төмен баға көрсетілген, нақтысын компаниядан сұраңыз.`,
          `Это настоящие дома компаний. У каждой взяты два самых недорогих ЖК, где опубликованы цены на 1, 2 и 3 комнаты (у NAK такой один). Цены с Korter.kz, ${date(collectedAt)}. Цена GBG: стоимость 1 m² с gbg.kz, умноженная на наименьшую площадь. Показана самая низкая цена для такого числа комнат, точную уточняйте у компании.`,
          `These are the companies’ real homes. For each we took the two least expensive developments with published prices for 1, 2 and 3 rooms (NAK has one). Prices come from Korter.kz, ${date(collectedAt)}. The GBG price is the price per m² on gbg.kz times the smallest area. It is the lowest price for that room count; confirm the exact one with the company.`
        )}
      </p>
    </>
  )
}

export default function Compare() {
  const { tr } = useMapText()
  const { data, failed, retry } = useHub()
  return (
    <Page>
      <PageHeader
        title={tr("Пәтерлерді салыстыру", "Сравнение квартир", "Compare flats")}
        tab={tr("Салыстыру", "Сравнение", "Compare")}
        description={tr(
          "Астана компанияларының пәтерлерін қатар қойып, айырмасын көріңіз.",
          "Поставьте квартиры разных компаний Астаны рядом и посмотрите разницу.",
          "Put flats of different Astana companies side by side and see the difference."
        )}
      />
      {data ? (
        <Picker projects={data.projects} collectedAt={data.collectedAt} />
      ) : failed ? (
        <LoadError onRetry={() => void retry()} />
      ) : (
        <Skeleton className="h-[60dvh] rounded-4xl" />
      )}
    </Page>
  )
}
