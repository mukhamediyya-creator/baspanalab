import { validNumber } from "@/lib/calc"
import { useI18n } from "@/lib/i18n"

export type Range = [min: number, max: number, integer?: boolean]

/** Says which values a field takes, or nothing when its value is fine. */
export function useRangeError() {
  const { tr, number } = useI18n()
  return (value: number, range: Range) => {
    if (validNumber(value, range)) return undefined
    const [min, max] = [number(range[0]), number(range[1])]
    return range[2] && Number.isFinite(value) && !Number.isInteger(value)
      ? tr(
          `${min} мен ${max} аралығындағы бүтін сан жазыңыз`,
          `Введите целое число от ${min} до ${max}`,
          `Enter a whole number from ${min} to ${max}`
        )
      : tr(`${min} мен ${max} аралығында жазыңыз`, `Введите от ${min} до ${max}`, `Enter ${min} to ${max}`)
  }
}
