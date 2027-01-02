import { CheckIcon } from "@/components/icons"
import { useId } from "react"
import { coverOf } from "@/components/gbg/renders"
import { useMapText } from "@/components/map/text"
import { pageOf } from "@/core/hub.js"
import { cn } from "@/lib/utils"

export type OwnHome = {
  id: string
  slug?: string
  name: string
  housingClass: string
  district: string | null
  quarters: number[]
  /** What the price is for, when it is not the whole development. */
  unit?: string
  price: number | null
}

/** The visitor chooses which GBG home stands next to the others. Nothing is chosen for them. */
export function OwnChooser({
  homes,
  chosen,
  onChoose,
  className,
}: {
  homes: OwnHome[]
  chosen: string[]
  onChoose: (id: string) => void
  className?: string
}) {
  const text = useMapText()
  const { tr } = text
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-4", className)}>
      <h2 id={id} className="text-2xl sm:text-3xl">
        {tr("Қасына GBG-дің қай үйін қоясыз?", "Какой дом GBG поставить рядом?", "Which GBG home should stand next to it?")}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {homes.map((home) => {
          const on = chosen.includes(home.id)
          const cover = coverOf(pageOf(home).replace("/gbg/", ""))
          return (
            <button
              key={home.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(home.id)}
              className={cn(
                "flex items-center gap-4 rounded-xl border bg-card p-2.5 pr-4 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
                on ? "border-chosen ring-2 ring-chosen" : "border-input hover:bg-muted"
              )}
            >
              {cover ? <img src={cover.small} alt="" className="size-20 shrink-0 rounded-md object-cover sm:h-24 sm:w-32" /> : null}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-lg font-semibold">{home.name}</span>
                {home.price ? (
                  <span className="font-medium tabular-nums">
                    {home.unit ? `${home.unit} ` : null}
                    {text.from(home.price)}
                  </span>
                ) : null}
                <span className="text-sm text-muted-foreground">
                  {[text.housingClass(home), home.district ? text.districtLong(home.district) : null, text.completion(home)]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-sm border border-input",
                  on && "border-chosen bg-chosen text-chosen-foreground"
                )}
              >
                {on ? <CheckIcon className="size-4" /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
