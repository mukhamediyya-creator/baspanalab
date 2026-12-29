import { Building2Icon, CheckIcon, ExternalLinkIcon, ScaleIcon, SearchXIcon } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { DemoViewers } from "@/components/company/demo-viewers"
import { compareKey, toggleCompared, useCompared } from "@/components/company/compare-store"
import type { CompanyProgram, CompanyProject, CompanyStore } from "@/components/company/types"
import { WHATSAPP_COLOURS, WhatsAppIcon } from "@/components/company/whatsapp"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { COMPARE_LIMIT } from "@/core/compare.js"
import { useI18n } from "@/lib/i18n"

const ALL = "all"

function Photo({ src, name }: { src: string; name: string }) {
  const [failed, setFailed] = useState(false)
  if (failed)
    return (
      <div className="-mt-(--card-spacing) grid aspect-[16/10] place-items-center bg-stage text-muted-foreground" aria-hidden>
        <Building2Icon className="size-10" />
      </div>
    )
  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      className="aspect-[16/10] w-full bg-stage object-cover"
      onError={() => setFailed(true)}
    />
  )
}

function ProjectCard({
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
  const picked = useCompared()
  const key = compareKey(company, project.name)
  const compared = picked.includes(key)
  return (
    <Card className="h-full">
      {project.page ? (
        <Link to={project.page} className="-mt-(--card-spacing) block [&>*]:mt-0">
          <Photo src={project.image} name={project.name} />
        </Link>
      ) : (
        <Photo src={project.image} name={project.name} />
      )}
      <CardHeader>
        <CardTitle className={project.sale === "active" ? "text-3xl font-bold" : "text-xl font-semibold"}>
          <h3>{project.page ? <Link to={project.page}>{project.name}</Link> : project.name}</h3>
        </CardTitle>
        <CardDescription>
          {project.cityName}, {project.address}
        </CardDescription>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {project.sale === "active" ? (
            <Badge className="h-6 gap-1.5">
              <span className="size-2 rounded-full bg-current motion-safe:animate-pulse" aria-hidden />
              {tr("Қазір сатылымда", "Сейчас в продаже", "On sale now")}
            </Badge>
          ) : null}
          {project.tags?.map((tag) => (
            <Badge key={tag} className="h-6 bg-warning-soft text-warning" variant="secondary">
              {tag}
            </Badge>
          ))}
          <Badge className={project.built ? "h-6 bg-success-soft text-success" : "h-6"} variant="secondary">
            {project.status}
          </Badge>
          <Badge variant="outline" className="h-6">
            {project.kind}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        {project.sale === "active" ? <DemoViewers /> : null}
        <dl className="flex flex-col gap-2">
          {project.rows.map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {project.caveat ? <p className="rounded-2xl bg-warning-soft px-4 py-3 text-warning">{project.caveat}</p> : null}
        {project.offers.length ? (
          <div className="flex flex-col gap-2">
            <span className="text-muted-foreground">{tr("Сатып алу тәсілдері", "Способы покупки", "Purchase options")}</span>
            <ul className="flex flex-wrap items-center gap-1.5">
              {project.offers.map(({ label, id }) => {
                return (
                  <li key={label}>
                    {id ? (
                      <Button variant="secondary" size="sm" className="max-md:h-11" onClick={() => onProgram(id)}>
                        {label}
                      </Button>
                    ) : (
                      <span className="inline-flex h-8 items-center rounded-4xl border px-3 text-sm max-md:h-11">{label}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <p className="text-muted-foreground">
            {tr("Сатып алу шарттарын нақтылаңыз", "Условия покупки уточняются", "Confirm purchase options")}
          </p>
        )}
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button
          variant={compared ? "default" : "secondary"}
          className="h-11 w-full"
          aria-pressed={compared}
          disabled={!compared && picked.length >= COMPARE_LIMIT}
          onClick={() => toggleCompared(key)}
        >
          {compared ? <CheckIcon data-icon="inline-start" /> : <ScaleIcon data-icon="inline-start" />}
          {compared
            ? tr("Салыстыруда", "В сравнении", "In comparison")
            : tr("Салыстыруға қосу", "Добавить к сравнению", "Add to comparison")}
          <span className="sr-only">: {project.name}</span>
        </Button>
        {project.page ? (
          <Button asChild className="h-11 w-full">
            <Link to={project.page}>
              {tr("Пәтер таңдау", "Выбрать квартиру", "Choose a flat")}
              <span className="sr-only">: {project.name}</span>
            </Link>
          </Button>
        ) : null}
        {project.sale === "active" ? (
          <Button asChild className={`h-11 w-full ${WHATSAPP_COLOURS}`}>
            <a href={chat} target="_blank" rel="noopener noreferrer">
              {tr("Брондап үлгеріңіз", "Успеть забронировать", "Book your flat")}
              <span className="sr-only">: {project.name}</span>
            </a>
          </Button>
        ) : null}
        {project.page ? null : (
          <Button asChild className={`h-11 w-full ${WHATSAPP_COLOURS}`}>
            <a href={chat} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon className="size-5" />
              {tr("WhatsApp-та жазу", "Написать в WhatsApp", "Message on WhatsApp")}
              <span className="sr-only">: {project.name}</span>
            </a>
          </Button>
        )}
        {project.page ? null : (
          <Button asChild variant="outline" className="h-11 w-full">
            <a href={project.source} target="_blank" rel="noopener noreferrer">
              {tr("Ресми дереккөз", "Официальный источник", "Official source")}
              <ExternalLinkIcon data-icon="inline-end" />
              <span className="sr-only">: {project.name}</span>
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}

/** A sold-out development stays as history: muted, with no way to buy. */
function SoldCard({ project }: { project: CompanyProject }) {
  const { tr } = useI18n()
  return (
    <Card className="h-full bg-muted/40">
      <div className="opacity-60 grayscale">
        <Photo src={project.image} name={project.name} />
      </div>
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-muted-foreground">
          <h3>{project.name}</h3>
        </CardTitle>
        <CardDescription>
          {project.cityName}, {project.address}
        </CardDescription>
        <div className="pt-1">
          <Badge variant="outline" className="h-6">
            {tr("Сатылып кетті", "Продано", "Sold out")}
          </Badge>
        </div>
      </CardHeader>
    </Card>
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
      <ProjectCard company={company} project={project} chat={chatAbout(project.name)} onProgram={onProgram} />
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
        <div className="flex flex-col gap-10">
          {featured.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{featured.map(card)}</ul> : null}
          {others.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{others.map(card)}</ul> : null}
          {sold.length ? (
            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-semibold">{tr("Сатылып кеткен кешендер", "Проданные комплексы", "Sold-out developments")}</h2>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {sold.map((project) => (
                  <li key={project.name}>
                    <SoldCard project={project} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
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
