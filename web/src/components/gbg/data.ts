import type { CompanyFilters, CompanyProgram, CompanyProject } from "@/components/company/types"
import { nearbyLead } from "@/components/gbg/nearby"
import { coverOf } from "@/components/gbg/renders"
import { flatKey } from "@/core/compare.js"
import { gbgData } from "@/core/gbg-data.js"
import { gbgDetails } from "@/core/gbg-details.js"
import { LANGS, type I18n, type Lang } from "@/lib/i18n"
import { createStore } from "@/lib/store"

export type GbgProject = {
  name: string
  source: string
  image: string
  kind: string
  status: string
  area: string
  floors: string
  completion: string
  city: string
  address: string
  programs: string[]
  built: boolean
  programIds: string[]
}
export type GbgProgram = { id: string; name: string; image: string; source: string; facts: string[][] }
export const projects = gbgData.projects as GbgProject[]
export const programs = gbgData.programs as GbgProgram[]

export const gbgStore = createStore<CompanyFilters>({ view: "projects", city: "", status: "", program: "", open: "" })

type Tr = I18n["tr"]
const CITIES: Record<string, [string, string, string]> = {
  astana: ["Астана", "Астана", "Astana"],
  almaty: ["Алматы", "Алматы", "Almaty"],
  shymkent: ["Шымкент", "Шымкент", "Shymkent"],
}
export const cityName = (city: string, tr: Tr) => tr(...CITIES[city])

const ADDRESSES: Record<string, [string, string]> = {
  BAQYT: [
    "А. Байтұрсынұлы, А426 және А427 көшелерінің қиылысы, Binom мектебінің қарсысында",
    "Пересечение А. Байтурсынулы, А426 и А427, напротив школы Binom",
  ],
  BIRLIK: ["А. Байтұрсынұлы көшесі, Мыңжылдық аллеясы маңы", "Улица А. Байтурсынова, рядом с аллеей Мынжылдык"],
  BAILYQ: ["А. Байтұрсынұлы көшесі, Нұрлы Жол вокзалы маңы", "Улица А. Байтурсынова, рядом с вокзалом Нурлы Жол"],
  "View Park": ["Ж. Нәжімеденов көшесі, 13", "Улица Ж. Нажимеденова, 13"],
  "SHATTYQ CITY": ["Бозарық", "Бозарык"],
  MURAGER: [
    "Алатау ауданы, Саин көшесінің батысы, Мөңке би көшесінің солтүстігі",
    "Алатауский район, западнее улицы Саина, севернее улицы Монке би",
  ],
  OZAT: ["Е-127 көшесі, 1", "Улица Е-127, 1"],
  KÖKJIEK: ["Сарайшық ауданы, А431 көшесі, 13", "Район Сарайшык, улица А431, 13"],
  "BILIM II": ["А. Байтұрсынұлы көшесі, 30/1", "Улица А. Байтурсынулы, 30/1"],
  "BILIM I": ["А. Байтұрсынұлы көшесі, 30", "Улица А. Байтурсынулы, 30"],
  SARATAN: ["А91 көшесі, 17", "Улица А91, 17"],
  ZAUZAR: ["Ш. Қалдаяқов көшесі, 44", "Улица Ш. Калдаякова, 44"],
  "BAI-TURSYN": ["А. Байтұрсынұлы көшесі, Мыңжылдық аллеясы маңы", "Улица А. Байтурсынова, вблизи аллеи Мынжылдык"],
  "View Park Family": ["Ж. Нәжімеденов көшесі, 13/1", "Улица Ж. Нажимеденова, 13/1"],
}
const PROGRAM_LABELS: Record<string, string> = {
  Наурыз: "nauryz",
  "Наурыз Әскери": "nauryz-askeri",
  "Свой дом 50/50": "svoi-dom-5050",
  "Раннее бронирование": "qonys",
  "Программа 30/70": "svoi-dom-3070",
}
/** The offer a label on a project refers to, or null when GBG has no page for it. */
export const programIdOf = (label: string) => PROGRAM_LABELS[label] ?? (label.startsWith("Рассрочка") ? "ipotekasyz-bolip-toleu" : null)

/** GBG writes these fields in mixed languages and formats: read them into one form. */
export function describeProject(project: GbgProject, tr: Tr) {
  const year = project.completion.match(/20\d{2}/)?.[0]
  const roman = project.completion.match(/(?:^|\s)(IV|III|II|I)(?=\s|$)/)?.[1]
  const date =
    year && roman
      ? tr(`${year} ж. ${roman} тоқсан`, `${roman} квартал ${year}`, `Q${["I", "II", "III", "IV"].indexOf(roman) + 1} ${year}`)
      : (year ?? "")
  const commissioned = tr("Пайдалануға берілген", "Введён в эксплуатацию", "Commissioned")
  const address = ADDRESSES[project.name]
  return {
    kind: !project.kind
      ? ""
      : /Business/.test(project.kind)
        ? tr("Бизнес класс", "Бизнес класс", "Business class")
        : /Comfort/.test(project.kind)
          ? tr("Комфорт класс", "Комфорт класс", "Comfort class")
          : tr("Стандарт класс", "Стандарт класс", "Standard class"),
    status: project.built
      ? tr("Тапсырылған", "Сдан", "Commissioned")
      : project.status
        ? tr("КЖК кепілдігі (GBG дерегі)", "Гарантия КЖК (по данным GBG)", "KHC guarantee (GBG information)")
        : tr("Салынып жатыр", "Строится", "Under construction"),
    area:
      project.area &&
      `${(project.area.match(/\d+(?:[.,]\d+)?/g) ?? [])
        .slice(0, 2)
        .map((value) => value.replace(",", "."))
        .join(" – ")} m²`,
    // "12 and 15" are two heights, "9 - 12" is a range.
    floors: (project.floors.match(/\d+/g) ?? []).join(project.floors.includes("and") ? ", " : " – "),
    completion: project.built ? [commissioned, date].filter(Boolean).join(", ") : date,
    address: address ? tr(address[0], address[1], project.address) : project.address,
    caveat:
      project.name === "SHATTYQ CITY"
        ? tr(
            "Сайтта тапсырылған деп белгіленген; 2026 жылғы нақты тоқсан көрсетілмеген.",
            "На сайте отмечен как сданный; конкретный квартал 2026 года не указан.",
            "Marked as commissioned; the specific quarter of 2026 is not given."
          )
        : project.name === "BAQYT"
          ? tr(
              "Көрсетілген мерзім өтті. Нақты тапсыру күйін GBG-ден сұраңыз.",
              "Указанный срок прошёл. Фактический статус уточняйте у GBG.",
              "The listed completion date has passed. Confirm the actual status with GBG."
            )
          : null,
  }
}

/** GBG developments on sale, in the order they are shown; all the others are sold out.
 *  From the site owner, 29.12.2026; MURAGER added on 2.1.2027. */
const ON_SALE = ["OZAT", "KÖKJIEK", "MURAGER", "SHYRAI RESIDENCE"]
const saleOf = (project: GbgProject) => (ON_SALE.includes(project.name) ? "active" : "sold")
const saleRank = (project: GbgProject) => {
  const rank = ON_SALE.indexOf(project.name)
  return rank < 0 ? ON_SALE.length : rank
}

/** Urgency labels, each shown only for what GBG sales has confirmed. Example:
 *  OZAT: { labels: ["lastFlats"], priceRise: "2027-01-15" }. The countdown disappears after that date. */
type Label = "lastFlats" | "lastFloors" | "bestSeller"
const CONFIRMED: Record<string, { labels?: Label[]; priceRise?: string }> = {}
function tagsOf(name: string, tr: Tr) {
  const { labels = [], priceRise } = CONFIRMED[name] ?? {}
  const text: Record<Label, string> = {
    lastFlats: tr("Соңғы пәтерлер", "Последние квартиры", "Last apartments"),
    lastFloors: tr("Соңғы қабаттар", "Последние этажи", "Last floors"),
    bestSeller: tr("Сатылым хиті", "Хит продаж", "Best seller"),
  }
  const days = priceRise ? Math.ceil((Date.parse(priceRise) - Date.now()) / 86_400_000) : 0
  const countdown =
    days > 0 ? [tr(`Баға өсуіне ${days} күн қалды`, `До повышения цен дней: ${days}`, `Days until price increase: ${days}`)] : []
  return [...labels.map((label) => text[label]), ...countdown]
}

const PAGE: Record<string, string> = {
  OZAT: "/gbg/ozat",
  KÖKJIEK: "/gbg/kokjiek",
  MURAGER: "/gbg/murager",
  "SHYRAI RESIDENCE": "/gbg/shyrai-residence",
}

/** SHYRAI RESIDENCE and MURAGER have no published price, so there is nothing to compare. */
const COMPARE: Record<string, string> = { OZAT: flatKey("gbg-ozat", 1), KÖKJIEK: flatKey("korter-4355", 1) }

/** Room counts and the lowest listed price of a development that has its layouts on our site. */
function flatRows(name: string, tr: Tr): CompanyProject["rows"] {
  const detail = Object.values(gbgDetails as Record<string, { name: string; plans: { rooms: number; price: number | null }[] }>).find(
    (item) => item.name === name
  )
  if (!detail) return []
  const rooms = [...new Set(detail.plans.map((plan) => plan.rooms))].sort((a, b) => a - b)
  const prices = detail.plans.flatMap((plan) => (plan.price ? [plan.price] : []))
  const from = prices.length ? `${Math.min(...prices).toLocaleString("en-US")} ₸/m²` : ""
  return [
    { id: "rooms", label: tr("Бөлме саны", "Комнат", "Rooms"), value: rooms.join(", ") },
    {
      id: "price",
      label: tr("Бағасы", "Цена", "Price"),
      value: from ? tr(`${from} бастап`, `от ${from}`, `from ${from}`) : tr("GBG-ден сұраңыз", "Уточняйте у GBG", "Ask GBG"),
    },
  ]
}

/** A figure GBG has not given is left out, never guessed. */
const rows = (list: CompanyProject["rows"]) => list.filter((row) => row.value)

/** The GBG data in the shape the company page draws. */
export function gbgProjects(tr: Tr): CompanyProject[] {
  return [...projects]
    .sort((a, b) => saleRank(a) - saleRank(b))
    .map((project) => {
      const facts = describeProject(project, tr)
      const slug = PAGE[project.name]?.replace("/gbg/", "") ?? ""
      const lead = nearbyLead(slug)
      return {
        name: project.name,
        source: project.source,
        image: coverOf(slug)?.small ?? project.image,
        built: project.built,
        sale: saleOf(project),
        page: PAGE[project.name],
        compare: COMPARE[project.name],
        nearby: lead ? tr(...lead) : undefined,
        tags: saleOf(project) === "active" ? tagsOf(project.name, tr) : [],
        city: project.city,
        cityName: cityName(project.city, tr),
        address: facts.address,
        status: facts.status,
        kind: facts.kind,
        rows: rows([
          ...flatRows(project.name, tr),
          { id: "area", label: tr("Пәтер ауданы", "Площадь квартир", "Flat area"), value: facts.area },
          { id: "floors", label: tr("Қабат саны", "Этажность", "Floors"), value: facts.floors },
          { id: "completion", label: tr("Тапсыру мерзімі", "Срок сдачи", "Completion"), value: facts.completion },
        ]),
        caveat: facts.caveat,
        offers: project.programs.map((label) => ({ label, id: programIdOf(label) })),
        programIds: project.programIds,
      }
    })
}
export const gbgPrograms = (lang: Lang): CompanyProgram[] =>
  programs.map((program) => ({ ...program, facts: program.facts[LANGS.findIndex((item) => item.id === lang)] }))
