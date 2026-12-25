import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react"
import { legacy, messages } from "@/core/i18n.js"

export type Lang = "kk" | "ru" | "en"
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "kk", label: "KZ", name: "Қазақша" },
  { id: "ru", label: "RU", name: "Русский" },
  { id: "en", label: "EN", name: "English" },
]
const index: Record<Lang, number> = { kk: 0, ru: 1, en: 2 }
const KEY = "baspanaLanguage"
const dictionary = messages as unknown as Record<string, string[]>
const renamed = legacy as unknown as Record<string, string[]>
const KK_MONTHS = "қаңтар,ақпан,наурыз,сәуір,мамыр,маусым,шілде,тамыз,қыркүйек,қазан,қараша,желтоқсан".split(",")
const locales: Record<Lang, string> = { kk: "ru-RU", ru: "ru-RU", en: "en-GB" }

// One number format everywhere, the same one the inputs use: 1,000,000 and 71.5.
const formats = [0, 1, 2].map((digits) => new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }))
export const formatNumber = (value: number, digits = 0) => (Number.isFinite(value) ? formats[Math.min(2, digits)].format(value) : "—")
export const formatMoney = (value: number) => (Number.isFinite(value) ? `${formatNumber(Math.round(value))}\u00a0₸` : "—")

function translateValue(value: string, lang: Lang) {
  if (lang === "kk") return value
  if (renamed[value]) return renamed[value][lang === "ru" ? 0 : 1]
  const quarter = value.match(/^(\d{4}) ж\. (I{1,3}|IV) тоқсан$/)
  if (quarter) return lang === "ru" ? `${quarter[2]} квартал ${quarter[1]}` : `${quarter[2]} quarter ${quarter[1]}`
  if (value.endsWith(" млн ₸ бастап"))
    return lang === "ru" ? `От ${value.replace(" бастап", "")}` : `From ${value.replace(" млн ₸ бастап", " million ₸")}`
  const room = value.match(/^(\d) бөлме, ([\d,]+) м² бастап$/)
  if (room) return lang === "ru" ? `${room[1]} комн., от ${room[2]} м²` : `${room[1]} rooms, from ${room[2]} m²`
  return value
}

function compactNumber(value: number, lang: Lang): string {
  if (value < 0) return `−${compactNumber(-value, lang)}`
  const [divisor, suffix] =
    value >= 1e9
      ? [1e9, { kk: " млрд", ru: " млрд", en: "B" }[lang]]
      : value >= 1e6
        ? [1e6, { kk: " млн", ru: " млн", en: "M" }[lang]]
        : value >= 1e3
          ? [1e3, { kk: " мың", ru: " тыс.", en: "K" }[lang]]
          : [1, ""]
  return formatNumber(value / divisor, 1) + suffix.replace(" ", "\u00a0")
}

function longDate(value: string | number, lang: Lang) {
  // A bare day means that day here, not midnight in London.
  const date = new Date(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00` : value)
  if (Number.isNaN(date.getTime())) return ""
  // Some browsers have no Kazakh month names, so they are written out here.
  if (lang === "kk") return `${date.getFullYear()} ж. ${date.getDate()} ${KK_MONTHS[date.getMonth()]}`
  return new Intl.DateTimeFormat(locales[lang], { day: "numeric", month: "long", year: "numeric" }).format(date).replace(/\s?г\.$/, "")
}

function monthLabel(period: string, lang: Lang) {
  const [year, month] = period.split("-").map(Number)
  if (lang === "kk") return `${year} ж. ${KK_MONTHS[month - 1]}`
  return new Intl.DateTimeFormat(locales[lang], { month: "long", year: "numeric" })
    .format(new Date(year, month - 1, 1))
    .replace(/\s?г\.$/, "")
}

function create(lang: Lang) {
  return {
    lang,
    /** Text by key from core/i18n.js. */
    t: (key: string) => dictionary[key]?.[index[lang]] ?? key,
    /** Inline text in the three languages: tr("қаз", "рус", "eng"). */
    tr: (kk: string, ru: string, en: string) => [kk, ru, en][index[lang]],
    /** Pick from a [kk, ru, en] array. */
    pick: (values: readonly string[]) => values[index[lang]],
    /** City names and database values written in Kazakh. */
    translate: (value: string) => translateValue(value, lang),
    number: formatNumber,
    money: formatMoney,
    compact: (value: number) => compactNumber(value, lang),
    date: (value: string | number) => longDate(value, lang),
    month: (period: string) => monthLabel(period, lang),
    years: (value: number) => {
      if (lang === "kk") return `${value} жыл`
      if (lang === "en") return `${value} ${value === 1 ? "year" : "years"}`
      const ten = value % 10
      const word = value % 100 > 10 && value % 100 < 15 ? "лет" : ten === 1 ? "год" : ten > 1 && ten < 5 ? "года" : "лет"
      return `${value} ${word}`
    },
  }
}
export type I18n = ReturnType<typeof create> & { setLang: (lang: Lang) => void }

const Context = createContext<I18n | null>(null)

function savedLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved && saved in index) return saved as Lang
  } catch {
    // Private mode: fall back to Kazakh.
  }
  return "kk"
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(savedLang)
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(KEY, lang)
    } catch {
      // The choice simply will not survive a reload.
    }
  }, [lang])
  const value = useMemo(() => ({ ...create(lang), setLang }), [lang])
  return <Context value={value}>{children}</Context>
}

export function useI18n() {
  const value = use(Context)
  if (!value) throw new Error("useI18n must be used inside I18nProvider")
  return value
}
