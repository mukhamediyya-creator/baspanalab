import type { ReactNode } from "react"
import { Link } from "react-router"
import { astanaCatalogue, CityMap } from "@/components/home/city-map"
import { CompanyLogo } from "@/components/shared/company"
import { Skeleton } from "@/components/ui/skeleton"
import { deposits } from "@/core/deposits.js"
import { useRules } from "@/lib/content"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

function Panel({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className={cn(
        "relative flex flex-col gap-4 rounded-2xl bg-card p-6 shadow-lift outline-none hover:bg-field focus-visible:ring-3 focus-visible:ring-ring",
        className
      )}
    >
      {children}
    </Link>
  )
}
function Big({ value, children }: { value: ReactNode; children: ReactNode }) {
  return (
    <span className="flex flex-col gap-1.5">
      <span className="text-6xl leading-none font-bold tracking-tighter tabular-nums sm:text-7xl">{value}</span>
      <span className="text-lg leading-snug text-muted-foreground">{children}</span>
    </span>
  )
}

/** What the site holds, each number with the thing it counts. Dashed lines lead to our mark: it is all in one place. */
export function Figures() {
  const { tr, number, translate } = useI18n()
  const { data: rules } = useRules()
  const programmes = new Map<string, number>()
  for (const { bank } of rules?.programs ?? []) programmes.set(bank, (programmes.get(bank) ?? 0) + 1)
  const open = deposits.filter((deposit) => !deposit.premium).sort((a, b) => b.rate - a.rate)
  const row = "flex items-center gap-3 border-t py-2.5"
  return (
    <section className="flex flex-col gap-10 lg:gap-14">
      <h2 className="mx-auto max-w-3xl text-center text-3xl leading-[1.08] sm:text-5xl">
        {tr("Сайтта не бар, санмен айтсақ", "Что есть на сайте, в цифрах", "What the site holds, in figures")}
      </h2>
      <div className="relative grid gap-5 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-8">
        <svg className="absolute inset-0 size-full max-lg:hidden" aria-hidden focusable="false">
          <g stroke="var(--input)" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round">
            <line x1="25%" x2="75%" y1="9rem" y2="9rem" />
            <line x1="50%" x2="50%" y1="9rem" y2="70%" />
          </g>
        </svg>

        <Panel to="/astana-map" className="lg:col-span-4">
          <Big value={number(astanaCatalogue.total)}>
            {tr("Астанада сатылып жатқан кешен", "комплекса продаются в Астане", "developments on sale in Astana")}
          </Big>
          <CityMap className="aspect-[5/4] w-full" />
          <span className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-chart-1" aria-hidden />
              {tr("Дайын", "Построены", "Completed")}
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-chart-2" aria-hidden />
              {tr("Салынып жатыр", "Строятся", "Under construction")}
            </span>
            <span className="ml-auto text-xs text-muted-foreground">© OpenStreetMap</span>
          </span>
        </Panel>

        <div className="grid place-items-center self-start max-lg:hidden lg:col-span-4 lg:h-72" aria-hidden>
          <span className="relative grid size-40 place-items-center rounded-full bg-card shadow-lift">
            <img src="/favicon.svg" alt="" className="size-22" />
          </span>
        </div>

        <Panel to="/matcher" className="lg:col-span-4">
          <Big value={rules ? number(rules.programs.length) : "11"}>
            {tr("ипотека бағдарламасын тексереміз", "ипотечных программ проверяем", "mortgage programmes we check")}
          </Big>
          {programmes.size ? (
            <span className="flex flex-1 flex-col max-sm:hidden">
              {[...programmes].map(([bank, count]) => (
                <span key={bank} className={cn(row, "flex-1 py-1.5")}>
                  <span className="grid w-20 shrink-0 place-items-center">
                    <CompanyLogo name={bank} size="sm" />
                  </span>
                  <span className="min-w-0 truncate">{translate(bank)}</span>
                  <span className="ml-auto font-bold tabular-nums">{count}</span>
                </span>
              ))}
            </span>
          ) : (
            <Skeleton className="mt-auto h-60 max-sm:hidden" />
          )}
        </Panel>

        <Panel to="/savings" className="lg:col-span-4">
          <span className="text-lg font-bold">{tr("Депозиттер, жылына", "Депозиты, годовых", "Deposits, a year")}</span>
          <span className="flex flex-col">
            {open.map((deposit) => (
              <span key={deposit.id} className={row}>
                <span className="min-w-0 truncate">{translate(deposit.bank)}</span>
                <span className="ml-auto font-bold tabular-nums">{number(deposit.rate, 2)}%</span>
              </span>
            ))}
          </span>
        </Panel>

        <Panel to="/savings" className="items-center justify-between sm:flex-row lg:col-span-8 lg:px-12">
          <Big value={`${number(open[0].rate, 2)}%`}>
            {tr(
              "Жарнаға жинау үшін депозиттің ең жоғары мөлшерлемесі",
              "Самая высокая ставка, чтобы накопить на взнос",
              "The highest rate for saving up a deposit"
            )}
          </Big>
          <svg
            viewBox="0 0 120 120"
            className="size-32 shrink-0 sm:size-36 lg:size-48"
            fill="none"
            strokeWidth="14"
            aria-hidden
            focusable="false"
          >
            <circle cx="60" cy="60" r="50" stroke="var(--muted)" />
            <circle
              cx="60"
              cy="60"
              r="50"
              pathLength="100"
              stroke="var(--chart-1)"
              strokeDasharray={`${open[0].rate} 100`}
              transform="rotate(-90 60 60)"
            />
          </svg>
        </Panel>
      </div>
    </section>
  )
}
