import type { ReactNode } from "react"
import { AnimatedNumber } from "@/components/shared/animated-number"
import { cn } from "@/lib/utils"

type Part = { value: number; className: string }
export type CompareRow = { label: string; value: number; parts: Part[]; note?: ReactNode }

/** Two sums on one scale, so the longer bar is the bigger sum. */
export function CompareBars({ rows, format, onBrand }: { rows: CompareRow[]; format: (value: number) => string; onBrand?: boolean }) {
  const top = Math.max(...rows.map((row) => row.value), 1)
  return (
    <dl className="flex flex-col gap-6">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="font-medium">{row.label}</dt>
            <dd className="shrink-0">
              <AnimatedNumber className="text-xl font-bold" value={row.value} format={format} />
            </dd>
          </div>
          <dd aria-hidden className={cn("flex h-4 overflow-hidden rounded-full", onBrand ? "bg-brand-foreground/10" : "bg-muted")}>
            {/* A negative part cannot be drawn, so the bar then shows the sum alone. */}
            {(row.parts.every((part) => part.value >= 0) ? row.parts : [{ ...row.parts[0], value: row.value }]).map((part) => (
              <span
                key={part.className}
                className={cn("transition-[width] duration-500", part.className)}
                style={{ width: `${(Math.max(0, part.value) / top) * 100}%` }}
              />
            ))}
          </dd>
          {row.note ? <dd className={cn("text-sm", onBrand ? "text-brand-muted" : "text-muted-foreground")}>{row.note}</dd> : null}
        </div>
      ))}
    </dl>
  )
}
