import { ExternalLinkIcon } from "@/components/icons"
import { useState } from "react"
import { Link } from "react-router"
import { DemoViewers } from "@/components/company/demo-viewers"
import { addFlat, chooseHouse, flatStore } from "@/components/company/compare-store"
import type { CompanyProgram, CompanyProject, CompanyStore } from "@/components/company/types"
import { WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { isOwn, OTHERS } from "@/core/compare.js"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const ALL = "all"

/** A GBG development is chosen as a whole: its flat follows the rooms of the others. */
function startComparison(key: string, company: string) {
  if (isOwn(key)) chooseHouse(key.split(":")[0])
  else addFlat(key)
  flatStore.set({ company: isOwn(key) ? OTHERS[0] : company })
}

function Photo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <div className="grid aspect-[16/10] size-full place-items-center bg-stage text-xl font-semibold text-muted-foreground" aria-hidden>
        {name}
      </div>
    )
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      className="aspect-[16/10] size-full bg-stage object-cover"
      onError={() => setFailed(true)}
    />
  )
}

/** One development across the full width: its picture, its facts and one clear next step. */
function ProjectPanel({
  company,
  project,
  chat,
  onProgram,
}: {
  company: string
  project: CompanyProject
  chat: string
  onProgram: (id: string) => void
}) {
  const { tr } = useI18n()
  const active = project.sale === "active"
  const button = "h-12 text-base"
  const whatsapp = (label: string) => (
    <Button asChild size="lg" className={cn(button, WHATSAPP_COLOURS)}>
      <a href={chat} target="_blank" rel="noopener noreferrer">
        <WhatsAppIcon className="size-5" />
        {label}
        <span className="sr-only">: {project.name}</span>
      </a>
    </Button>
  )
  return (
    <article className="grid overflow-hidden rounded-xl bg-card ring-1 ring-border lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {project.page ? (
        <Link to={project.page} tabIndex={-1} aria-hidden className="block">
          <Photo src={project.image} name="" />
        </Link>
      ) : (
        <Photo src={project.image} name={project.name} />
      )}
      <div className="flex flex-col gap-6 p-6 sm:p-9">
        <div className="flex flex-col gap-2">
          <p className={cn("font-semibold", active || !project.built ? "text-primary" : "text-success")}>
            {[active ? tr("Қазір сатылымда", "Сейчас в продаже", "On sale now") : project.status, project.kind].filter(Boolean).join(", ")}
          </p>
          <h3 className="text-3xl leading-none font-bold tracking-tight sm:text-4xl">
            {project.page ? (
              <Link to={project.page} className="hover:text-primary">
                {project.name}
              </Link>
            ) : (
              project.name
            )}
          </h3>
          <p className="text-muted-foreground">
            {project.cityName}, {project.address}
          </p>
          {active ? <DemoViewers /> : null}
        </div>
        <dl className="flex flex-col divide-y border-y">
          {project.rows.map(({ label, value, id }) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className={cn("text-right font-semibold tabular-nums", id === "price" && "text-xl font-bold")}>{value}</dd>
            </div>
          ))}
        </dl>
        {project.nearby || project.tags?.length ? (
          <p>{[project.nearby, ...(project.tags ?? []).map((tag) => `${tag}.`)].filter(Boolean).join(" ")}</p>
        ) : null}
        {project.caveat ? <p className="rounded-lg bg-warning-soft px-4 py-3 text-warning">{project.caveat}</p> : null}
        <div className="flex flex-col gap-1">
          <span className="font-semibold">{tr("Сатып алу тәсілдері", "Способы покупки", "Purchase options")}</span>
          {project.offers.length ? (
            <ul className="flex flex-wrap gap-x-4">
              {project.offers.map(({ label, id }) => (
                <li key={label}>
                  {id ? (
                    <button
                      type="button"
                      className="min-h-9 rounded-sm text-left text-primary underline decoration-primary/35 underline-offset-4 outline-none hover:decoration-primary focus-visible:ring-3 focus-visible:ring-ring max-md:min-h-11"
                      onClick={() => onProgram(id)}
                    >
                      {label}
                    </button>
                  ) : (
                    <span className="inline-flex min-h-9 items-center max-md:min-h-11">{label}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              {tr("Сатып алу шарттарын нақтылаңыз", "Условия покупки уточняются", "Confirm purchase options")}
            </p>
          )}
        </div>
        <div className="mt-auto flex flex-wrap gap-3">
          {project.page ? (
            <Button asChild size="lg" className={button}>
              <Link to={project.page}>
                {project.rows.some((row) => row.id === "rooms")
                  ? tr("Пәтер таңдау", "Выбрать квартиру", "Choose a flat")
                  : tr("Толығырақ көру", "Подробнее", "See details")}
                <span className="sr-only">: {project.name}</span>
              </Link>
            </Button>
          ) : null}
          {active || !project.page
            ? whatsapp(
                active
                  ? tr("Брондап үлгеріңіз", "Успеть забронировать", "Book your flat")
                  : tr("WhatsApp-та жазу", "Написать в WhatsApp", "Message on WhatsApp")
              )
            : null}
          {project.compare ? (
            <Button asChild variant="outline" size="lg" className={button}>
              <Link to="/compare" onClick={() => startComparison(project.compare!, company)}>
                {tr("Басқалармен салыстыру", "Сравнить с другими", "Compare with others")}
                <span className="sr-only">: {project.name}</span>
              </Link>
            </Button>
          ) : null}
          {project.page ? null : (
            <Button asChild variant="outline" size="lg" className={button}>
              <a href={project.source} target="_blank" rel="noopener noreferrer">
                {tr("Ресми дереккөз", "Официальный источник", "Official source")}
                <ExternalLinkIcon data-icon="inline-end" />
                <span className="sr-only">: {project.name}</span>
              </a>
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

/** A finished sale is shown with pride: full colour, one word about the result, nothing to buy.
 *  "Commissioned" is said only of buildings GBG itself lists as commissioned. */
function SoldProject({ project }: { project: CompanyProject }) {
  const { tr } = useI18n()
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-xl">
        <Photo src={project.image} name={project.name} />
      </div>
      <div>
        <h3 className="text-xl font-bold tracking-tight">{project.name}</h3>
        <p className="text-muted-foreground">
          {project.cityName}, {project.address}
        </p>
        <p className="font-semibold text-success">
          {project.built ? tr("Объект тапсырылды", "Объект сдан", "Commissioned") : tr("Сатылып кетті", "Продано", "Sold out")}
        </p>
      </div>
    </div>
  )
}

function Options({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: [string, string][]
  onChange: (value: string) => void
}) {
  return (
    <Field className="w-auto">
      <FieldTitle id={id}>{label}</FieldTitle>
      <ToggleGroup
        type="single"
        variant="outline"
        size="lg"
        spacing={1}
        value={value || ALL}
        onValueChange={(next) => next && onChange(next === ALL ? "" : next)}
        aria-labelledby={id}
        className="flex-wrap"
      >
        {options.map(([option, text]) => (
          <ToggleGroupItem key={option} value={option || ALL} className="h-11">
            {text}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  )
}

export function Projects({
  company,
  projects,
  programs,
  store,
  statusOptions,
  chatAbout,
  onProgram,
}: {
  company: string
  projects: CompanyProject[]
  programs: CompanyProgram[]
  store: CompanyStore
  statusOptions: { planned: string; built: string }
  chatAbout: (name: string) => string
  onProgram: (id: string) => void
}) {
  const { tr } = useI18n()
  const { city, status, program } = store.use()
  const cities = [...new Map(projects.map((project) => [project.city, project.cityName]))]
  const all = tr("Барлығы", "Все", "All")
  const shown = projects.filter(
    (project) =>
      (!city || project.city === city) &&
      (!status || (status === "built") === project.built) &&
      (!program || project.programIds.includes(program))
  )
  const onSale = shown.filter((project) => project.sale !== "sold")
  const sold = shown.filter((project) => project.sale === "sold")
  const featured = onSale.filter((project) => project.sale === "active")
  const others = onSale.filter((project) => project.sale !== "active")
  const card = (project: CompanyProject) => (
    <li key={project.name}>
      <ProjectPanel company={company} project={project} chat={chatAbout(project.name)} onProgram={onProgram} />
    </li>
  )
  const available = programs.filter((item) => projects.some((project) => project.programIds.includes(item.id)))
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-5">
        {/* A company that builds in one city has nothing to filter by. */}
        {cities.length > 1 ? (
          <Options
            id="company-city"
            label={tr("Қала", "Город", "City")}
            value={city}
            onChange={(next) => store.set({ city: next })}
            options={[["", all], ...cities]}
          />
        ) : null}
        <Options
          id="company-status"
          label={tr("Күйі", "Статус", "Status")}
          value={status}
          onChange={(next) => store.set({ status: next })}
          options={[
            ["", all],
            ["planned", statusOptions.planned],
            ["built", statusOptions.built],
          ]}
        />
        <Field className="w-full sm:w-64">
          <FieldLabel htmlFor="company-program">{tr("Сатып алу тәсілі", "Способ покупки", "Purchase option")}</FieldLabel>
          <Select value={program || ALL} onValueChange={(next) => store.set({ program: next === ALL ? "" : next })}>
            <SelectTrigger id="company-program" className="h-11! w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              <SelectGroup>
                <SelectItem value={ALL}>{all}</SelectItem>
                {available.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {tr("Көрсетілді", "Показано", "Showing")}: {shown.length} / {projects.length}
      </p>
      {shown.length ? (
        <div className="flex flex-col gap-16">
          {featured.length ? <ul className="flex flex-col gap-8">{featured.map(card)}</ul> : null}
          {others.length ? <ul className="flex flex-col gap-8">{others.map(card)}</ul> : null}
          {sold.length ? (
            <section className="flex flex-col gap-6">
              <h2 className="text-2xl sm:text-3xl">{tr("Сатылған объектілер", "Реализованные объекты", "Completed sales")}</h2>
              <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {sold.map((project) => (
                  <li key={project.name}>
                    <SoldProject project={project} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {tr("Бұл сүзгіге сәйкес кешен жоқ.", "По этим фильтрам комплексов нет.", "No developments match these filters.")}
            </EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" className="h-11" onClick={() => store.set({ city: "", status: "", program: "" })}>
              {tr("Сүзгілерді тазарту", "Сбросить фильтры", "Reset filters")}
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}
