import { Building2Icon, ExternalLinkIcon, SearchXIcon } from "lucide-react"
import { useState } from "react"
import { cityName, describeProject, gbgStore, programIdOf, programs, projects, type GbgProject } from "@/components/gbg/data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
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

function ProjectCard({ project, onProgram }: { project: GbgProject; onProgram: (id: string) => void }) {
  const { tr } = useI18n()
  const facts = describeProject(project, tr)
  return (
    <Card className="h-full">
      <Photo src={project.image} name={project.name} />
      <CardHeader>
        <CardTitle className="text-xl font-semibold">
          <h3>{project.name}</h3>
        </CardTitle>
        <CardDescription>
          {cityName(project.city, tr)}, {facts.address}
        </CardDescription>
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Badge className={project.built ? "h-6 bg-success-soft text-success" : "h-6"} variant="secondary">
            {facts.status}
          </Badge>
          <Badge variant="outline" className="h-6">
            {facts.kind}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <dl className="flex flex-col gap-2">
          {[
            [tr("Пәтер ауданы", "Площадь квартир", "Flat area"), facts.area],
            [tr("Қабат саны", "Этажность", "Floors"), facts.floors],
            [tr("Тапсыру мерзімі", "Срок сдачи", "Completion"), facts.completion],
          ].map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        {facts.caveat ? <p className="rounded-2xl bg-warning-soft px-4 py-3 text-warning">{facts.caveat}</p> : null}
        {project.programs.length ? (
          <div className="flex flex-col gap-2">
            <span className="text-muted-foreground">{tr("Сатып алу тәсілдері", "Способы покупки", "Purchase options")}</span>
            <ul className="flex flex-wrap items-center gap-1.5">
              {project.programs.map((label) => {
                const id = programIdOf(label)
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
      <CardFooter>
        <Button asChild variant="outline" className="h-11 w-full">
          <a href={project.source} target="_blank" rel="noopener noreferrer">
            {tr("Ресми дереккөз", "Официальный источник", "Official source")}
            <ExternalLinkIcon data-icon="inline-end" />
            <span className="sr-only">: {project.name}</span>
          </a>
        </Button>
      </CardFooter>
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

export function Projects({ onProgram }: { onProgram: (id: string) => void }) {
  const { tr } = useI18n()
  const { city, status, program } = gbgStore.use()
  const all = tr("Барлығы", "Все", "All")
  const shown = projects.filter(
    (project) =>
      (!city || project.city === city) &&
      (!status || (status === "built") === project.built) &&
      (!program || project.programIds.includes(program))
  )
  const available = programs.filter((item) => projects.some((project) => project.programIds.includes(item.id)))
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-5">
        <Options
          id="gbg-city"
          label={tr("Қала", "Город", "City")}
          value={city}
          onChange={(next) => gbgStore.set({ city: next })}
          options={[
            ["", all],
            ["astana", cityName("astana", tr)],
            ["shymkent", cityName("shymkent", tr)],
          ]}
        />
        <Options
          id="gbg-status"
          label={tr("Күйі", "Статус", "Status")}
          value={status}
          onChange={(next) => gbgStore.set({ status: next })}
          options={[
            ["", all],
            ["planned", tr("Тапсыру мерзімі көрсетілген", "С указанным сроком сдачи", "Scheduled completion")],
            ["built", tr("Тапсырылған", "Сданные", "Commissioned")],
          ]}
        />
        <Field className="w-full sm:w-64">
          <FieldLabel htmlFor="gbg-program">{tr("Сатып алу тәсілі", "Способ покупки", "Purchase option")}</FieldLabel>
          <Select value={program || ALL} onValueChange={(next) => gbgStore.set({ program: next === ALL ? "" : next })}>
            <SelectTrigger id="gbg-program" className="h-11! w-full">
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
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((project) => (
            <li key={project.name}>
              <ProjectCard project={project} onProgram={onProgram} />
            </li>
          ))}
        </ul>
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
            <Button variant="outline" className="h-11" onClick={() => gbgStore.set({ city: "", status: "", program: "" })}>
              {tr("Сүзгілерді тазарту", "Сбросить фильтры", "Reset filters")}
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </div>
  )
}
