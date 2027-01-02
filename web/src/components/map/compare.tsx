import { CheckIcon, ExternalLinkIcon, MapPinIcon, PlusIcon, Trash2Icon, XIcon } from "@/components/icons"
import { useState, type CSSProperties, type ReactNode } from "react"
import { toast } from "sonner"
import { OwnChooser } from "@/components/company/own-chooser"
import { COMPARE_LIMIT, compareStore, type Development } from "@/components/map/catalog"
import { StatusBadge, useMapText } from "@/components/map/text"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { Company } from "@/components/shared/company"
import { NumberField } from "@/components/shared/number-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { FieldGroup } from "@/components/ui/field"
import { canCompare, isOwn, sideBySide, toggleChoice } from "@/core/compare.js"
import { hasMapPoint, safeSourceUrl } from "@/core/astana-map-model.js"
import { mortgage } from "@/core/finance.js"
import { cn } from "@/lib/utils"

const LIMITS = { down: [0, 90], rate: [0, 40], years: [1, 30] } as const
const within = (value: number, [min, max]: readonly [number, number]) => Number.isFinite(value) && value >= min && value <= max

export function CompareButton({ id, name, className }: { id: string; name: string; className?: string }) {
  const { tr } = useMapText()
  const on = compareStore.use().ids.includes(id)
  function toggle() {
    const { ids } = compareStore.get()
    const next = toggleChoice(ids, id, COMPARE_LIMIT) as string[]
    if (next !== ids) return compareStore.set({ ids: next })
    toast.info(
      tr(
        "Бірден 3 ЖК-ға дейін салыстыруға болады. Басқасын қосу үшін біреуін алып тастаңыз.",
        "Сравнить можно до 3 ЖК. Уберите один, чтобы добавить другой.",
        "You can compare up to 3 developments. Remove one to add another."
      )
    )
  }
  return (
    <Button variant={on ? "default" : "outline"} className={className} aria-pressed={on} onClick={toggle}>
      {on ? <CheckIcon data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
      {tr("Салыстыру", "Сравнить", "Compare")}
      <span className="sr-only">: {name}</span>
    </Button>
  )
}

/** The lowest known value, or null when there is nothing to tell apart. */
const bestOf = (values: (number | null | undefined)[]) => {
  const known = values.filter((value): value is number => Number.isFinite(value))
  return new Set(known).size > 1 ? Math.min(...known) : null
}

function ComparisonTable({
  projects,
  onShow,
  onRemove,
}: {
  projects: Development[]
  onShow: (id: string) => void
  onRemove: (id: string) => void
}) {
  const text = useMapText()
  const { m, money, number } = text
  const { ids, down, rate, years } = compareStore.use()
  const valid = within(down, LIMITS.down) && within(rate, LIMITS.rate) && within(years, LIMITS.years)
  const loans = projects.map(({ price }) => (valid && price ? mortgage({ price, down, rate, years }) : null))
  const bestPrice = bestOf(projects.map((project) => project.price))
  const bestPayment = bestOf(loans.map((loan) => loan?.payment))
  const bestDate = bestOf(projects.map((project) => project.quarters[0]))
  const none = <span className="text-muted-foreground">–</span>
  const muted = (value: string) => <span className="text-muted-foreground">{value}</span>
  const loanCell = (value: number | undefined) => (value === undefined ? none : <AnimatedNumber value={value} format={money} />)

  const rows: { label: string; big?: boolean; cell: (project: Development, index: number) => ReactNode }[] = [
    {
      label: m("cmpPrice"),
      big: true,
      cell: ({ price }) =>
        price ? (
          <>
            {money(price)}
            {price === bestPrice ? <Badge className="mt-1.5 h-6 bg-lime text-lime-foreground">{m("cmpCheapest")}</Badge> : null}
          </>
        ) : (
          muted(m("cmpPriceUnknown"))
        ),
    },
    {
      label: m("cmpMonthly"),
      big: true,
      cell: ({ price }, index) => (
        <>
          {price ? loanCell(loans[index]?.payment) : muted(m("cmpNoPrice"))}
          {bestPayment !== null && loans[index]?.payment === bestPayment ? (
            <Badge variant="secondary" className="mt-1.5 h-6">
              {m("cmpLowPay")}
            </Badge>
          ) : null}
        </>
      ),
    },
    { label: m("cmpDeposit"), cell: (_, index) => loanCell(loans[index]?.deposit) },
    { label: m("cmpInterest"), cell: (_, index) => loanCell(loans[index]?.interest) },
    { label: m("cmpTotal"), cell: (_, index) => loanCell(loans[index]?.total) },
    {
      label: m("cmpDone"),
      cell: (project) => (
        <>
          {text.completion(project) ?? muted(m("cmpNoDate"))}
          {bestDate !== null && project.quarters[0] === bestDate ? (
            <Badge variant="secondary" className="mt-1.5 h-6">
              {m("cmpEarliest")}
            </Badge>
          ) : null}
        </>
      ),
    },
    { label: m("cmpStatus"), cell: (project) => <StatusBadge status={project.status} /> },
    { label: m("cmpFinish"), cell: (project) => text.finishes(project.finishes) },
    { label: m("cmpClass"), cell: (project) => text.housingClass(project) },
    { label: m("cmpDistrict"), cell: (project) => (project.district ? text.district(project.district) : none) },
    { label: m("cmpOffers"), cell: (project) => number(project.offers.length) },
    {
      label: m("cmpRange"),
      cell: ({ price, priceMax }) => (price && priceMax && priceMax > price ? `${money(price)} – ${money(priceMax)}` : none),
    },
    { label: m("cmpUpdated"), cell: ({ updated }) => (updated.length ? updated.map(text.day).join(", ") : none) },
  ]
  const row =
    "grid grid-cols-[repeat(var(--columns),minmax(0,1fr))] gap-x-3 gap-y-1 px-4 py-3.5 sm:grid-cols-[9.5rem_repeat(var(--columns),minmax(0,1fr))] sm:gap-x-6 sm:px-6"
  return (
    <div role="table" aria-label={m("cmpTitle")} className="divide-y text-sm" style={{ "--columns": projects.length } as CSSProperties}>
      <div role="row" className={cn(row, "sticky top-0 z-10 border-b bg-popover")}>
        <span role="columnheader" className="max-sm:sr-only">
          <span className="sr-only">{m("cmpTitle")}</span>
        </span>
        {projects.map((project) => (
          <div key={project.id} role="columnheader" className="flex min-w-0 flex-col items-start gap-1.5">
            <Company name={project.developer} className="max-w-full text-muted-foreground max-sm:[&>span:last-child]:sr-only" />
            <span className="max-w-full text-base leading-snug font-semibold wrap-break-word">{project.name}</span>
            {ids.includes(project.id) ? (
              <Button variant="ghost" size="sm" className="-ml-3 text-muted-foreground" onClick={() => onRemove(project.id)}>
                {text.tr("Алып тастау", "Убрать", "Remove")}
                <span className="sr-only">: {project.name}</span>
              </Button>
            ) : null}
          </div>
        ))}
      </div>
      {rows.map((item) => (
        <div key={item.label} role="row" className={row}>
          <span role="rowheader" className="col-span-full text-muted-foreground sm:col-span-1">
            {item.label}
          </span>
          {projects.map((project, index) => (
            <div
              key={project.id}
              role="cell"
              className={cn(
                "flex min-w-0 flex-col items-start wrap-break-word tabular-nums",
                item.big ? "font-semibold sm:text-xl" : "font-medium"
              )}
            >
              {item.cell(project, index)}
            </div>
          ))}
        </div>
      ))}
      <div role="row" className={row}>
        <span role="rowheader" className="sr-only sm:not-sr-only sm:text-muted-foreground">
          {text.tr("Сілтемелер", "Ссылки", "Links")}
        </span>
        {projects.map((project) => {
          const official = safeSourceUrl(project.officialUrl)
          const link = official ?? safeSourceUrl(project.primarySaleUrl)
          return (
            <div key={project.id} role="cell" className="flex min-w-0 flex-col items-start gap-2">
              {hasMapPoint(project) ? (
                <Button
                  variant="secondary"
                  className="h-auto min-h-11 max-w-full whitespace-normal sm:min-h-9"
                  onClick={() => onShow(project.id)}
                >
                  <MapPinIcon data-icon="inline-start" className="max-sm:hidden" />
                  {m("cmpOpen")}
                </Button>
              ) : null}
              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 py-1 font-medium text-primary underline-offset-4 hover:underline"
                >
                  {official ? text.tr("Компания сайты", "Сайт застройщика", "Developer website") : m("offerSource")}
                  <ExternalLinkIcon className="size-3.5 shrink-0 max-sm:hidden" aria-hidden />
                </a>
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Floating list of the picked developments and the comparison itself. */
export function CompareTray({ projects, onShow }: { projects: Development[]; onShow: (id: string) => void }) {
  const { m, tr, number } = useMapText()
  const { ids, house, down, rate, years } = compareStore.use()
  const [open, setOpen] = useState(false)
  const shown = sideBySide(ids, house) as string[]
  const picked = shown.flatMap((id) => projects.find((project) => project.id === id) ?? [])
  // Next to anything else the visitor chooses a GBG home, in the dialog.
  const enough = picked.length > 1 || ids.some((id) => !isOwn(id))
  const homes = projects.filter((project) => isOwn(project.id)).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity))
  const remove = (id: string) => {
    const next = ids.filter((item) => item !== id)
    compareStore.set({ ids: next })
    if (!next.some((item) => !isOwn(item)) && next.length < 2) setOpen(false)
  }

  if (!picked.length) return null
  const error = (value: number, limits: readonly [number, number]) =>
    within(value, limits)
      ? undefined
      : tr(
          `${number(limits[0])} мен ${number(limits[1])} аралығында`,
          `От ${number(limits[0])} до ${number(limits[1])}`,
          `${number(limits[0])} to ${number(limits[1])}`
        )
  return (
    <>
      <section
        aria-label={m("cmpTitle")}
        className="pointer-events-auto flex w-full max-w-xl items-center gap-2 rounded-4xl bg-card p-2 shadow-sm ring-1 ring-foreground/10 lg:w-fit lg:max-w-full"
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 text-muted-foreground"
          aria-label={m("cmpClear")}
          title={m("cmpClear")}
          onClick={() => compareStore.set({ ids: [], house: null })}
        >
          <Trash2Icon />
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm font-medium sm:hidden">{picked.map((project) => project.name).join(", ")}</span>
        <ul className="flex min-w-0 flex-1 gap-1.5 max-sm:hidden">
          {picked.map((project) => (
            <li key={project.id} className="flex min-h-10 min-w-0 items-center rounded-3xl bg-muted px-3 has-[button]:pr-0">
              <span className="truncate text-sm font-medium">{project.name}</span>
              {ids.includes(project.id) ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0"
                  aria-label={`${m("cmpRemove")}: ${project.name}`}
                  onClick={() => remove(project.id)}
                >
                  <XIcon />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
        <span className="sr-only" role="status">
          {tr(`Салыстыруға ${picked.length} ЖК таңдалды`, `К сравнению выбрано: ${picked.length}`, `${picked.length} picked to compare`)}
        </span>
        {enough ? (
          <Button className="h-11 shrink-0" onClick={() => setOpen(true)}>
            {tr("Салыстыру", "Сравнить", "Compare")}
            <span className="tabular-nums sm:hidden">{picked.length}</span>
          </Button>
        ) : (
          <span className="shrink-0 px-2 text-sm text-muted-foreground">
            {tr("Тағы біреуін қосыңыз", "Добавьте ещё один", "Add one more")}
          </span>
        )}
      </section>
      <Dialog open={open && enough} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[calc(100svh-1rem)] max-w-[calc(100%-1rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[calc(100svh-4rem)] sm:max-w-4xl"
        >
          <header className="flex items-start justify-between gap-4 p-4 sm:p-6 sm:pb-5">
            <div className="flex flex-col gap-1.5">
              <DialogTitle className="text-xl leading-tight font-semibold sm:text-2xl">{m("cmpBig")}</DialogTitle>
              <DialogDescription className="max-sm:sr-only">{m("cmpNote")}</DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="secondary" size="icon-lg" aria-label={m("cmpClose")}>
                <XIcon />
              </Button>
            </DialogClose>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain border-t" tabIndex={0} role="region" aria-label={m("cmpTitle")}>
            <OwnChooser
              homes={homes}
              chosen={shown.filter(isOwn)}
              onChoose={(id) => compareStore.set({ house: id, ids: ids.filter((item) => !isOwn(item)) })}
              className="p-4 sm:p-6"
            />
            {canCompare(shown) ? (
              <>
                <FieldGroup className="grid grid-cols-3 gap-3 bg-muted/60 p-4 sm:gap-6 sm:px-6">
                  <NumberField
                    label={tr("Жарна", "Взнос", "Deposit")}
                    value={down}
                    unit="%"
                    onChange={(next) => compareStore.set({ down: next })}
                    error={error(down, LIMITS.down)}
                  />
                  <NumberField
                    label={tr("Мөлшерлеме", "Ставка", "Rate")}
                    value={rate}
                    unit="%"
                    onChange={(next) => compareStore.set({ rate: next })}
                    error={error(rate, LIMITS.rate)}
                  />
                  <NumberField
                    label={tr("Мерзім", "Срок", "Term")}
                    value={years}
                    unit={tr("жыл", "лет", "years")}
                    onChange={(next) => compareStore.set({ years: next })}
                    error={error(years, LIMITS.years)}
                  />
                </FieldGroup>
                <ComparisonTable
                  projects={picked}
                  onRemove={remove}
                  onShow={(id) => {
                    setOpen(false)
                    onShow(id)
                  }}
                />
                <p className="p-4 text-sm text-muted-foreground sm:hidden">{m("cmpNote")}</p>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
