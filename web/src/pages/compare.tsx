import { CheckIcon, ExternalLinkIcon, ScaleIcon, XIcon } from "lucide-react"
import type { ReactNode } from "react"
import { CompanySwitch } from "@/components/company/company-switch"
import { clearCompared, compareKey, toggleCompared, useCompared } from "@/components/company/compare-store"
import { CONTACTS } from "@/components/company/contacts"
import type { CompanyProject, RowId } from "@/components/company/types"
import { useChat, WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { gbgProjects } from "@/components/gbg/data"
import { nakProjects } from "@/components/nak/data"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { COMPARE_LIMIT } from "@/core/compare.js"
import { useI18n } from "@/lib/i18n"

type Chosen = CompanyProject & { key: string; company: keyof typeof CONTACTS }

export default function Compare() {
  const i18n = useI18n()
  const { tr } = i18n
  const picked = useCompared()
  const chatAbout = useChat()
  const groups = [
    { company: "GBG" as const, projects: gbgProjects(tr).filter((project) => project.sale !== "sold") },
    { company: "NAK" as const, projects: nakProjects(i18n) },
  ]
  const all: Chosen[] = groups.flatMap(({ company, projects }) =>
    projects.map((project) => ({ ...project, company, key: compareKey(company, project.name) }))
  )
  const chosen = picked.flatMap((key) => all.find((project) => project.key === key) ?? [])
  const full = picked.length >= COMPARE_LIMIT
  const unknown = <span className="text-muted-foreground">{tr("көрсетілмеген", "не указано", "not stated")}</span>
  const fact = (id: RowId) => (project: Chosen) => project.rows.find((row) => row.id === id)?.value ?? unknown

  const rows: [string, (project: Chosen) => ReactNode][] = [
    [tr("Компания", "Компания", "Company"), (project) => project.company],
    [tr("Қала", "Город", "City"), (project) => project.cityName],
    [tr("Мекенжай", "Адрес", "Address"), (project) => project.address],
    [tr("Күйі", "Статус", "Status"), (project) => project.status],
    [tr("Үй класы", "Класс жилья", "Class"), (project) => project.kind],
    [tr("Бағасы, 1 m²", "Цена за 1 m²", "Price per m²"), fact("price")],
    [tr("Пәтер ауданы", "Площадь квартир", "Flat area"), fact("area")],
    [tr("Бөлме саны", "Комнат", "Rooms"), fact("rooms")],
    [tr("Қабат саны", "Этажность", "Floors"), fact("floors")],
    [tr("Тапсыру мерзімі", "Срок сдачи", "Completion"), fact("completion")],
    [
      tr("Сатып алу тәсілдері", "Способы покупки", "Purchase options"),
      (project) =>
        project.offers.length ? (
          <ul className="flex flex-col gap-1">
            {project.offers.map((offer) => (
              <li key={offer.label}>{offer.label}</li>
            ))}
          </ul>
        ) : (
          unknown
        ),
    ],
    [tr("Ескерту", "Примечание", "Note"), (project) => (project.caveat ? <span className="text-warning">{project.caveat}</span> : "—")],
  ]

  return (
    <Page>
      <CompanySwitch />
      <PageHeader
        title={tr("Кешендерді салыстыру", "Сравнение комплексов", "Compare developments")}
        tab={tr("Салыстыру", "Сравнение", "Compare")}
        description={tr(
          `GBG мен NAK кешендерінің 2–${COMPARE_LIMIT} данасын таңдап, қатар қараңыз.`,
          `Выберите от 2 до ${COMPARE_LIMIT} комплексов GBG и NAK и смотрите их рядом.`,
          `Pick 2 to ${COMPARE_LIMIT} GBG and NAK developments and see them side by side.`
        )}
      />

      <div className="flex flex-col gap-5">
        {groups.map(({ company, projects }) => (
          <fieldset key={company} className="flex flex-col gap-2">
            <legend className="pb-2 font-semibold">{company}</legend>
            <div className="flex flex-wrap gap-2">
              {projects.map((project) => {
                const key = compareKey(company, project.name)
                const on = picked.includes(key)
                return (
                  <Button
                    key={key}
                    variant={on ? "default" : "outline"}
                    className="h-11 px-4"
                    aria-pressed={on}
                    disabled={!on && full}
                    onClick={() => toggleCompared(key)}
                  >
                    {on ? <CheckIcon data-icon="inline-start" /> : null}
                    {project.name}
                  </Button>
                )
              })}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" className="text-sm text-muted-foreground tabular-nums">
            {tr(
              `Таңдалды: ${picked.length} / ${COMPARE_LIMIT}`,
              `Выбрано: ${picked.length} из ${COMPARE_LIMIT}`,
              `Picked: ${picked.length} of ${COMPARE_LIMIT}`
            )}
          </p>
          {picked.length ? (
            <Button variant="ghost" className="h-11" onClick={clearCompared}>
              {tr("Тазарту", "Очистить", "Clear")}
            </Button>
          ) : null}
        </div>
      </div>

      {chosen.length < 2 ? (
        <Empty className="mt-8 min-h-64 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ScaleIcon />
            </EmptyMedia>
            <EmptyTitle>{tr("Кемінде екі кешен таңдаңыз", "Выберите хотя бы два комплекса", "Pick at least two developments")}</EmptyTitle>
            <EmptyDescription>
              {tr("Жоғарыдағы атауларды басыңыз.", "Нажмите на названия выше.", "Press the names above.")}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="mt-8 rounded-4xl bg-card p-2">
          {/* The table scrolls sideways on a narrow screen; the row names stay put. */}
          {/* Narrow enough on a phone for two developments to sit next to each other. */}
          <Table
            className="table-fixed text-sm [--col:7.75rem] [--label:5.5rem] sm:text-base sm:[--col:13rem] sm:[--label:8rem] [&_td]:px-2 [&_th]:px-2"
            style={{ minWidth: `calc(var(--label) + ${chosen.length} * var(--col))` }}
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="sticky left-0 z-10 w-(--label) bg-card">
                  <span className="sr-only">{tr("Көрсеткіш", "Показатель", "Measure")}</span>
                </TableHead>
                {chosen.map((project) => (
                  <TableHead key={project.key} className="h-auto py-3 align-top whitespace-normal">
                    <div className="flex flex-col gap-2">
                      <img src={project.image} alt="" className="aspect-[16/10] w-full rounded-2xl bg-stage object-cover" />
                      <div className="flex items-start justify-between gap-1 max-sm:flex-col">
                        <span className="min-w-0 text-base font-semibold break-words sm:text-lg">{project.name}</span>
                        <Button
                          variant="ghost"
                          size="icon-lg"
                          className="size-11 shrink-0"
                          aria-label={tr(`${project.name} кешенін алып тастау`, `Убрать ${project.name}`, `Remove ${project.name}`)}
                          onClick={() => toggleCompared(project.key)}
                        >
                          <XIcon />
                        </Button>
                      </div>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(([label, value]) => (
                <TableRow key={label}>
                  <TableHead scope="row" className="sticky left-0 z-10 bg-card align-top text-sm whitespace-normal text-muted-foreground">
                    <div className="py-3">{label}</div>
                  </TableHead>
                  {chosen.map((project) => (
                    <TableCell key={project.key} className="align-top font-medium whitespace-normal tabular-nums">
                      {value(project)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              <TableRow className="hover:bg-transparent">
                <TableHead scope="row" className="sticky left-0 z-10 bg-card">
                  <span className="sr-only">{tr("Байланыс", "Связь", "Contact")}</span>
                </TableHead>
                {chosen.map((project) => (
                  <TableCell key={project.key} className="align-top whitespace-normal">
                    <div className="flex flex-col gap-2">
                      <Button asChild className={`h-11 ${WHATSAPP_COLOURS}`}>
                        <a href={chatAbout(CONTACTS[project.company].whatsapp, project.name)} target="_blank" rel="noopener noreferrer">
                          <WhatsAppIcon className="size-5" />
                          WhatsApp
                          <span className="sr-only">: {project.name}</span>
                        </a>
                      </Button>
                      <Button asChild variant="outline" className="h-11">
                        <a href={project.source} target="_blank" rel="noopener noreferrer">
                          {tr("Дереккөз", "Источник", "Source")}
                          <ExternalLinkIcon data-icon="inline-end" />
                          <span className="sr-only">: {project.name}</span>
                        </a>
                      </Button>
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      <p className="max-w-2xl pt-6 text-sm text-muted-foreground">
        {tr(
          "Мәліметтер компаниялардың сайттарынан: GBG 23.11.2026, NAK 28.12.2026 тексерілген. Компания көрсетпеген дерек бос қалдырылды. Баға мен шарттарды компаниядан растаңыз.",
          "Сведения с сайтов компаний: GBG проверены 23.11.2026, NAK 28.12.2026. Чего компания не указала, то не заполнено. Цену и условия уточняйте у компании.",
          "From the companies’ websites: GBG checked on 23 Nov 2026, NAK on 28 Dec 2026. What a company does not state is left blank. Confirm prices and terms with the company."
        )}
      </p>
    </Page>
  )
}
