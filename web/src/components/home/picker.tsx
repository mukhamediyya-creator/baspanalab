import { PICK_STEP, pickStore, usePicks, type Order, type Stage } from "@/components/home/picks"
import { useMapText } from "@/components/map/text"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { PAYMENT_LIMITS, paymentStore } from "@/lib/calc"

const ANY = "any"

function Filter({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value || ANY} onValueChange={(next) => onChange(next === ANY ? "" : next)}>
        <SelectTrigger id={id} className="h-12! w-full text-base">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map(([option, text]) => (
              <SelectItem key={option} value={option || ANY}>
                {text}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  )
}

/** The question of the whole site: rooms and a payment in, real homes below. */
export function Picker() {
  const text = useMapText()
  const { tr, money } = text
  const { monthly, rooms, districts } = usePicks()
  const { district, stage, order } = pickStore.use()
  const set = (patch: Partial<ReturnType<typeof pickStore.get>>) => pickStore.set({ ...patch, shown: PICK_STEP })
  return (
    <div className="grid items-end gap-x-10 gap-y-6 rounded-xl bg-card p-5 text-card-foreground ring-1 ring-border sm:p-7 md:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex flex-col gap-2.5">
        <span id="picker-rooms" className="font-semibold">
          {tr("Бөлме саны", "Сколько комнат", "Rooms")}
        </span>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={1}
          value={String(rooms)}
          onValueChange={(next) => next && pickStore.set({ rooms: Number(next), shown: PICK_STEP })}
          aria-labelledby="picker-rooms"
        >
          {[1, 2, 3, 4].map((count) => (
            <ToggleGroupItem key={count} value={String(count)} className="size-12 bg-field text-lg">
              {count}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="flex flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span id="picker-monthly" className="font-semibold">
            {tr("Айына қанша төлей аласыз", "Сколько можете платить в месяц", "What you can pay a month")}
          </span>
          <span className="text-2xl font-bold tracking-tight tabular-nums">{money(monthly)}</span>
        </div>
        <Slider
          className="h-10"
          aria-labelledby="picker-monthly"
          {...PAYMENT_LIMITS}
          value={[monthly]}
          onValueChange={([next]) => {
            paymentStore.set({ monthly: next })
            pickStore.set({ shown: PICK_STEP })
          }}
        />
      </div>
      <div className="grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-3 md:col-span-2 max-sm:[&>:first-child]:col-span-2">
        <Filter
          id="picker-district"
          label={tr("Астананың ауданы", "Район Астаны", "District of Astana")}
          value={district}
          options={[
            ["", tr("Кез келген аудан", "Любой район", "Any district")],
            ...districts.map((item): [string, string] => [item, text.district(item)]).sort((a, b) => a[1].localeCompare(b[1], "ru")),
          ]}
          onChange={(next) => set({ district: next })}
        />
        <Filter
          id="picker-stage"
          label={tr("Дайындығы", "Готовность", "Stage")}
          value={stage}
          options={[
            ["", tr("Бәрі", "Любая", "Any")],
            ["completed", tr("Дайын", "Готовые", "Finished")],
            ["building", tr("Салынуда", "Строятся", "In progress")],
          ]}
          onChange={(next) => set({ stage: next as Stage })}
        />
        <Filter
          id="picker-order"
          label={tr("Алдымен", "Сначала", "Show first")}
          value={order}
          options={[
            ["cheap", tr("Арзаны", "Дешевле", "Cheapest")],
            ["dear", tr("Қымбаты", "Дороже", "Dearest")],
            ["soon", tr("Ертерек", "Раньше", "Soonest")],
          ]}
          onChange={(next) => set({ order: next as Order })}
        />
        {district || stage ? (
          <Button
            variant="ghost"
            className="col-span-2 h-11 justify-self-start text-base sm:col-span-3"
            onClick={() => set({ district: "", stage: "" })}
          >
            {tr("Сүзгілерді тазарту", "Сбросить фильтры", "Clear the filters")}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
