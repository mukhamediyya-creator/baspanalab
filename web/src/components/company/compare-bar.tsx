import { XIcon } from "lucide-react"
import { Link } from "react-router"
import { clearCompared, useCompared } from "@/components/company/compare-store"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

/** Follows the visitor down a company page once something is picked. */
export function CompareBar() {
  const { tr } = useI18n()
  const count = useCompared().length
  if (!count) return null
  return (
    <div
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-30 flex flex-wrap items-center gap-2 rounded-4xl border bg-card p-2 pl-4 shadow-lg max-sm:right-24 sm:left-1/2 sm:-translate-x-1/2"
      data-print="hide"
    >
      <span role="status" className="mr-auto text-sm font-semibold tabular-nums">
        {tr(`Таңдалды: ${count}`, `Выбрано: ${count}`, `Picked: ${count}`)}
      </span>
      <Button variant="ghost" className="size-11 sm:w-auto" aria-label={tr("Тазарту", "Очистить", "Clear")} onClick={clearCompared}>
        <XIcon className="sm:hidden" />
        <span className="max-sm:hidden">{tr("Тазарту", "Очистить", "Clear")}</span>
      </Button>
      <Button asChild className="h-11 px-5">
        <Link to="/compare">{tr("Салыстыру", "Сравнить", "Compare")}</Link>
      </Button>
    </div>
  )
}
