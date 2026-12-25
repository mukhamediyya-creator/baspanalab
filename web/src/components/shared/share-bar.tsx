import { cn } from "@/lib/utils"

export type Share = { label: string; value: number; text: string; className: string }

/** Parts of one sum: a proportional bar with its exact figures below. */
export function ShareBar({ parts, onBrand }: { parts: Share[]; onBrand?: boolean }) {
  const total = parts.reduce((sum, part) => sum + Math.max(0, part.value), 0) || 1
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-4 gap-1 overflow-hidden rounded-full" aria-hidden>
        {parts.map((part) => (
          <span
            key={part.label}
            className={cn("min-w-1.5 rounded-full transition-[flex-grow] duration-500", part.className)}
            style={{ flexGrow: Math.max(0, part.value) / total, flexBasis: 0 }}
          />
        ))}
      </div>
      <dl className="flex flex-col gap-2.5">
        {parts.map((part) => (
          <div key={part.label} className="flex items-center gap-3 text-sm">
            <span className={cn("size-3 shrink-0 rounded-full", part.className)} aria-hidden />
            <dt className={onBrand ? "text-brand-muted" : "text-muted-foreground"}>{part.label}</dt>
            <dd className="ml-auto font-semibold tabular-nums">{part.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
