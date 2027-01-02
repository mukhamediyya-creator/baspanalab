import type { CompanyFilters, CompanyProgram, CompanyProject } from "@/components/company/types"
import { flatKey } from "@/core/compare.js"
import { nakData } from "@/core/nak-data.js"
import { LANGS, type I18n, type Lang } from "@/lib/i18n"
import { createStore } from "@/lib/store"

export const nakStore = createStore<CompanyFilters>({ view: "projects", city: "", status: "", program: "", open: "" })

const KINDS: Record<string, [string, string, string]> = {
  comfort: ["Комфорт класс", "Комфорт класс", "Comfort class"],
  "comfort-plus": ["Комфорт+ класс", "Комфорт+ класс", "Comfort+ class"],
  "business-plus": ["Бизнес+ класс", "Бизнес+ класс", "Business+ class"],
}

const languageIndex = (lang: Lang) => LANGS.findIndex((item) => item.id === lang)
const programName = (id: string) => nakData.programs.find((program) => program.id === id)!.name

/** The NAK data in the shape the company page draws. */
export function nakProjects({ tr, lang, money }: Pick<I18n, "tr" | "lang" | "money">): CompanyProject[] {
  const index = languageIndex(lang)
  return nakData.projects.map((project) => {
    const { quarter, year } = project.completion
    const date = tr(`${year} ж. ${quarter} тоқсан`, `${quarter} квартал ${year}`, `Q${quarter} ${year}`)
    const price = money(project.price)
    const rows: CompanyProject["rows"] = [
      { id: "price", label: tr("Бағасы, 1 m²", "Цена за 1 m²", "Price per m²"), value: tr(`${price}-ден`, `от ${price}`, `from ${price}`) },
      { id: "rooms", label: tr("Бөлме саны", "Комнат", "Rooms"), value: project.rooms.join(", ") },
    ]
    if (project.floors) rows.push({ id: "floors", label: tr("Қабат саны", "Этажность", "Floors"), value: String(project.floors) })
    rows.push({ id: "completion", label: tr("Тапсыру мерзімі", "Срок сдачи", "Completion"), value: date })
    // The quarter is over but NAK still lists the building as under construction.
    const late = !project.built && new Date(year, quarter * 3, 1) <= new Date(nakData.checkedAt)
    return {
      name: project.name,
      source: project.source,
      image: project.image,
      // The only NAK development with published prices for 1, 2 and 3 rooms.
      compare: project.name === "Bayaan" ? flatKey("korter-4384", 1) : undefined,
      built: project.built,
      city: "astana",
      cityName: tr("Астана", "Астана", "Astana"),
      address: project.address[index],
      status: project.built ? tr("Дайын", "Готовый", "Ready") : tr("Салынып жатыр", "Строится", "Under construction"),
      kind: tr(...KINDS[project.kind]),
      rows,
      caveat: late
        ? tr(
            "Көрсетілген мерзім өтті. Нақты тапсыру күйін NAK-тан сұраңыз.",
            "Указанный срок прошёл. Фактический статус уточняйте у NAK.",
            "The listed completion date has passed. Confirm the actual status with NAK."
          )
        : null,
      offers: project.programIds.map((id: string) => ({ label: programName(id), id })),
      programIds: project.programIds,
    }
  })
}

export const nakPrograms = (lang: Lang): CompanyProgram[] =>
  nakData.programs.map((program) => ({ ...program, facts: program.facts[languageIndex(lang)] }))
