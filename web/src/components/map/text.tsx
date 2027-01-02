import { useMemo } from "react"
import { PIN_GLYPHS } from "@/components/map/pin"
import type { Development, Status } from "@/components/map/catalog"
import { Badge } from "@/components/ui/badge"
import { astanaText, classText, districtText } from "@/core/astana-map-i18n.js"
import { useI18n, type I18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const QUARTERS = ["I", "II", "III", "IV"]

function create(i18n: I18n) {
  const { lang, tr, money, date } = i18n
  /** The map's own dictionary, without middle dots between phrases. */
  const m = (key: string, values?: Record<string, string>) => astanaText(key, lang, values).replaceAll(" · ", ", ")
  const status = (value: Status) => {
    if (value === "mixed") return tr("Бір бөлігі дайын, қара әрлеу", "Частично готов, черновая", "Partly completed, rough finish")
    if (value === "completed") return tr("Дайын, қара әрлеу", "Готов, черновая", "Completed, rough finish")
    return m(value)
  }
  const quarter = (key: number) => {
    const year = Math.floor(key / 10)
    const roman = QUARTERS[(key % 10) - 1]
    return tr(`${year} ж. ${roman} тоқсан`, `${roman} квартал ${year}`, `Q${key % 10} ${year}`)
  }
  return {
    ...i18n,
    m,
    /** Full status words, as in the legend. */
    status,
    /** First words only: for a badge next to other facts. */
    statusShort: (value: Status) => status(value).split(",")[0],
    unconfirmed: tr("Сатылымы расталмаған", "Продажи не подтверждены", "Sale not confirmed"),
    /** Construction stage of an unconfirmed development: its finish is not claimed. */
    stage: (value: Status) => (value === "completed" ? tr("Пайдалануға берілген", "Сдан в эксплуатацию", "Commissioned") : status(value)),
    housingClass: (project: { id: string; housingClass: string; registryClass?: string | null }) =>
      // GBG calls OZAT "standard class"; the catalogue only knows the nearest word for it.
      project.id === "gbg-ozat"
        ? tr("Стандарт", "Стандарт", "Standard")
        : project.housingClass === "unknown" && project.registryClass
          ? `${project.registryClass}, ${m("registryShort")}`
          : classText(project.housingClass, lang),
    classOption: (value: string) => (value.startsWith("registry:") ? `${value.slice(9)}, ${m("registryShort")}` : classText(value, lang)),
    district: (value: string | null) => (value ? districtText(value, lang) : m("unknownDistrict")),
    /** With the word "district", because Almaty is also a city. */
    districtLong: (value: string) =>
      tr(`${districtText(value, lang)} ауданы`, `район ${districtText(value, lang)}`, `${districtText(value, lang)} district`),
    finishes: (values: string[]) =>
      values
        .map((value, index) => {
          const text = m(value === "unknown" ? "finishUnknown" : value)
          return index ? text.toLowerCase() : text
        })
        .join(", "),
    from: (price: number) => tr(`${money(price)} бастап`, `от ${money(price)}`, `from ${money(price)}`),
    quarter,
    completion: ({ quarters }: Pick<Development, "quarters">) => {
      if (!quarters.length) return null
      const last = quarters[quarters.length - 1]
      return quarters.length === 1 ? quarter(last) : `${quarter(quarters[0])} – ${quarter(last)}`
    },
    /** Calendar date exactly as published, whatever the visitor's time zone. */
    day: (value: string) => date(`${value.slice(0, 10)}T12:00:00`) || value,
    source: (value: string) => value.replaceAll(" · ", ", "),
  }
}
export function useMapText() {
  const i18n = useI18n()
  return useMemo(() => create(i18n), [i18n])
}
export type MapText = ReturnType<typeof useMapText>

/** The pin's colour and shape in small, always next to the status in words. */
export function StatusMark({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      aria-hidden
      data-status={status}
      className={cn("map-status-mark grid size-5 shrink-0 place-items-center rounded-full", className)}
    >
      <svg viewBox="0 0 24 24" className="size-3">
        <path className="map-pin-glyph" d={PIN_GLYPHS[status]} />
      </svg>
    </span>
  )
}

export function UnconfirmedBadge() {
  const { unconfirmed } = useMapText()
  return (
    <Badge variant="outline" className="h-6 gap-1.5 pl-1">
      <StatusMark status="unknown" className="size-4" />
      {unconfirmed}
    </Badge>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  const { statusShort } = useMapText()
  return (
    <Badge variant="secondary" className="h-6">
      {statusShort(status)}
    </Badge>
  )
}
