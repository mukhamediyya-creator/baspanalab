import { ChevronsUpDownIcon, SearchIcon, SlidersHorizontalIcon, XIcon } from "@/components/icons"
import { useMemo, useState } from "react"
import { filterStore, type Development, type MapFilters } from "@/components/map/catalog"
import { useMapText } from "@/components/map/text"
import { CompanyLogo } from "@/components/shared/company"
import { NumberField } from "@/components/shared/number-field"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { CONSTRUCTION_STATUSES, HOUSING_CLASSES, normalizeSearch } from "@/core/astana-map-model.js"
import { PROMOTED } from "@/core/hub.js"

const ALL = "all"
const set = filterStore.set

/** Choices that exist in the catalogue, so no filter leads to an empty list by itself. */
function useOptions(projects: Development[]) {
  const text = useMapText()
  return useMemo(() => {
    const has = (test: (project: Development) => boolean) => projects.some(test)
    const registry = ["I", "II", "III", "IV"].filter((value) => has((project) => project.registryClass?.split(" ")[0] === value))
    return {
      developers: [...new Set(projects.map((project) => project.developer))].sort(
        (a, b) => Number(b === PROMOTED) - Number(a === PROMOTED) || a.localeCompare(b, text.lang)
      ),
      statuses: (CONSTRUCTION_STATUSES as Development["status"][])
        .filter((value) => has((project) => project.status === value))
        .map((value) => ({ value, label: text.status(value) })),
      classes: [
        ...(HOUSING_CLASSES as string[]).filter((value) => has((project) => project.housingClass === value)),
        ...registry.map((value) => `registry:${value}`),
      ].map((value) => ({ value, label: text.classOption(value) })),
      districts: [...new Set(projects.map((project) => project.district))]
        .map((value) => ({ value: value ?? "__unknown", label: text.district(value) }))
        .sort((a, b) => Number(a.value === "__unknown") - Number(b.value === "__unknown") || a.label.localeCompare(b.label, text.lang)),
    }
  }, [projects, text])
}

function DeveloperSelect({ value, developers, modal }: { value: string; developers: string[]; modal: boolean }) {
  const { m, tr } = useMapText()
  const [open, setOpen] = useState(false)
  const choose = (developer: string) => {
    set({ developer })
    setOpen(false)
  }
  return (
    <Field>
      <FieldLabel htmlFor="map-developer">{m("developer")}</FieldLabel>
      <Popover open={open} onOpenChange={setOpen} modal={modal}>
        <PopoverTrigger asChild>
          <Button
            id="map-developer"
            variant="secondary"
            role="combobox"
            aria-expanded={open}
            className="h-11 w-full justify-between bg-input/50 font-normal"
          >
            <span className="flex min-w-0 items-center gap-2">
              {value ? <CompanyLogo name={value} size="sm" className="h-7 max-w-16" /> : null}
              <span className="truncate">{value || m("allDevelopers")}</span>
            </span>
            <ChevronsUpDownIcon data-icon="inline-end" className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
          <Command filter={(item, search) => (normalizeSearch(item).includes(normalizeSearch(search)) ? 1 : 0)}>
            <CommandInput placeholder={tr("Компания атауы", "Название компании", "Company name")} />
            <CommandList>
              <CommandEmpty>{tr("Ондай компания жоқ.", "Такой компании нет.", "No such company.")}</CommandEmpty>
              <CommandGroup>
                <CommandItem value={m("allDevelopers")} data-checked={!value} onSelect={() => choose("")}>
                  {m("allDevelopers")}
                </CommandItem>
                {developers.map((developer) => (
                  <CommandItem key={developer} value={developer} data-checked={developer === value} onSelect={() => choose(developer)}>
                    <CompanyLogo name={developer} size="sm" />
                    <span className="truncate">{developer}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </Field>
  )
}

function OptionSelect({
  id,
  label,
  all,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  all: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
        <SelectTrigger id={id} className="h-11! w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectGroup>
            <SelectItem value={ALL}>{all}</SelectItem>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

function Fields({ projects, modal }: { projects: Development[]; modal: boolean }) {
  const { m, tr } = useMapText()
  const filters = filterStore.use()
  const options = useOptions(projects)
  return (
    <FieldGroup className="gap-5">
      <DeveloperSelect value={filters.developer} developers={options.developers} modal={modal} />
      <OptionSelect
        id="map-status"
        label={m("status")}
        all={m("allStatuses")}
        value={filters.status}
        options={options.statuses}
        onChange={(status) => set({ status })}
      />
      <div className="grid grid-cols-2 gap-3">
        <OptionSelect
          id="map-class"
          label={m("housingClass")}
          all={m("allClasses")}
          value={filters.housingClass}
          options={options.classes}
          onChange={(housingClass) => set({ housingClass })}
        />
        <OptionSelect
          id="map-district"
          label={m("district")}
          all={m("allDistricts")}
          value={filters.district}
          options={options.districts}
          onChange={(district) => set({ district })}
        />
      </div>
      <NumberField
        label={tr("Бағасы, ең көбі", "Цена, до", "Price, up to")}
        value={filters.maxPrice}
        onChange={(price) => set({ maxPrice: price > 0 ? price : null })}
        money
        unit="₸"
        description={tr(
          "Бағасы көрсетілмеген ЖК бұл сүзгімен шықпайды.",
          "ЖК без указанной цены с этим фильтром не показываются.",
          "Developments with no listed price are left out by this filter."
        )}
      />
      <Field orientation="horizontal">
        <FieldLabel htmlFor="map-in-view">{m("inView")}</FieldLabel>
        <Switch id="map-in-view" checked={filters.inView} onCheckedChange={(inView) => set({ inView })} />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel htmlFor="map-labels">{m("labels")}</FieldLabel>
        <Switch id="map-labels" checked={filters.labels} onCheckedChange={(labels) => set({ labels })} />
      </Field>
    </FieldGroup>
  )
}

/** One chip per filter in use, each removable on its own. */
function useChips(filters: MapFilters) {
  const { m, tr, money, status, classOption, district } = useMapText()
  const chips: { key: string; label: string; clear: Partial<MapFilters> }[] = []
  if (filters.developer) chips.push({ key: "developer", label: filters.developer, clear: { developer: "" } })
  if (filters.status) chips.push({ key: "status", label: status(filters.status as Development["status"]), clear: { status: "" } })
  if (filters.housingClass) chips.push({ key: "class", label: classOption(filters.housingClass), clear: { housingClass: "" } })
  if (filters.district)
    chips.push({ key: "district", label: district(filters.district === "__unknown" ? null : filters.district), clear: { district: "" } })
  if (filters.maxPrice)
    chips.push({
      key: "price",
      label: tr(`${money(filters.maxPrice)} дейін`, `до ${money(filters.maxPrice)}`, `up to ${money(filters.maxPrice)}`),
      clear: { maxPrice: null },
    })
  if (filters.inView) chips.push({ key: "view", label: m("inView"), clear: { inView: false } })
  return chips
}

export function SearchAndFilters({ projects, found, desktop }: { projects: Development[]; found: number; desktop: boolean }) {
  const { m, tr, number } = useMapText()
  const filters = filterStore.use()
  const chips = useChips(filters)
  const [open, setOpen] = useState(false)
  const trigger = (
    <Button variant={chips.length ? "default" : "secondary"} className="h-11">
      <SlidersHorizontalIcon data-icon="inline-start" />
      {m("filters")}
      {chips.length ? <span className="tabular-nums">{chips.length}</span> : null}
    </Button>
  )
  const reset = (
    <Button variant="outline" className="h-11" onClick={filterStore.reset}>
      {tr("Тазарту", "Сбросить", "Reset")}
    </Button>
  )
  const show = tr(`${number(found)} ЖК көрсету`, `Показать ${number(found)} ЖК`, `Show ${number(found)}`)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <InputGroup className="h-11">
          <InputGroupInput
            type="search"
            aria-label={m("search")}
            placeholder={m("search")}
            autoComplete="off"
            maxLength={120}
            className="text-base placeholder:text-ellipsis [&::-webkit-search-cancel-button]:hidden"
            value={filters.query}
            onChange={(event) => set({ query: event.target.value })}
          />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          {filters.query ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                aria-label={tr("Іздеуді тазарту", "Очистить поиск", "Clear search")}
                onClick={() => set({ query: "" })}
              >
                <XIcon />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
        {desktop ? (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>{trigger}</PopoverTrigger>
            <PopoverContent
              align="end"
              className="max-h-(--radix-popover-content-available-height) w-96 gap-5 overflow-y-auto p-5"
              aria-label={m("filters")}
            >
              <Fields projects={projects} modal={false} />
              <div className="grid grid-cols-2 gap-2">
                {reset}
                <Button className="h-11" onClick={() => setOpen(false)}>
                  {show}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        ) : (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>{trigger}</SheetTrigger>
            <SheetContent side="bottom" showCloseButton={false} aria-describedby={undefined} className="max-h-[88svh] rounded-t-4xl">
              <SheetHeader className="flex-row items-center justify-between pb-3">
                <SheetTitle className="text-xl font-semibold">{m("filters")}</SheetTitle>
                <SheetClose asChild>
                  <Button variant="secondary" size="icon-lg" aria-label={m("close")}>
                    <XIcon />
                  </Button>
                </SheetClose>
              </SheetHeader>
              <div className="min-h-0 overflow-y-auto px-6 py-1">
                <Fields projects={projects} modal />
              </div>
              <SheetFooter className="grid grid-cols-2 pt-4">
                {reset}
                <SheetClose asChild>
                  <Button className="h-11">{show}</Button>
                </SheetClose>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        )}
      </div>
      {chips.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={tr("Қосылған сүзгілер", "Включённые фильтры", "Filters in use")}>
          {chips.map((chip) => (
            <li key={chip.key} className="max-w-full">
              <Button
                variant="secondary"
                size="sm"
                className="max-w-full max-lg:h-10"
                onClick={() => set(chip.clear)}
                aria-label={`${tr("Сүзгіні алып тастау", "Убрать фильтр", "Remove filter")}: ${chip.label}`}
              >
                <span className="truncate">{chip.label}</span>
                <XIcon data-icon="inline-end" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
