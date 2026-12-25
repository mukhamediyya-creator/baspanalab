import { MATCHER_CITIES } from "@/core/matcher-engine.js"
import type { I18n } from "@/lib/i18n"

const STATUSES: [string, string, string, string][] = [
  ["single", "Жалғызбын", "Один/одна", "Single"],
  ["married", "Отбасылымын", "В браке", "Married"],
  ["singleParent", "Жалғызбасты ата-анамын", "Одинокий родитель", "Single parent"],
]
type Option = { id: string; label: string }
const options = (rows: string[][], { pick }: Pick<I18n, "pick">): Option[] => rows.map(([id, ...names]) => ({ id, label: pick(names) }))

export const cityOptions = (i18n: Pick<I18n, "pick">) =>
  options(
    MATCHER_CITIES.filter(([id]) => id !== "other"),
    i18n
  )
export const maritalOptions = (i18n: Pick<I18n, "pick">) => options(STATUSES, i18n)
export const labelOf = (list: Option[], id: string | undefined) => list.find((item) => item.id === id)?.label
