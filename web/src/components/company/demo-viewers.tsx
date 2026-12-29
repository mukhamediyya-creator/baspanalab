import { useEffect, useState } from "react"
import { useI18n } from "@/lib/i18n"

/** A made-up number for design mockups. It exists only in `npm run dev`: the published site
 *  must never show invented visitors to real buyers. */
function Counter() {
  const { tr } = useI18n()
  const [count, setCount] = useState(64)
  useEffect(() => {
    let timer: number
    const step = () => {
      setCount((now) => Math.min(70, Math.max(60, now + Math.floor(Math.random() * 7) - 3)))
      timer = window.setTimeout(step, 4000 + Math.random() * 3000)
    }
    timer = window.setTimeout(step, 4000)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <p className="flex items-center gap-2 font-semibold">
      <span className="size-2.5 rounded-full bg-red-500 motion-safe:animate-pulse" aria-hidden />
      <span className="tabular-nums">
        {tr(`Қазір ${count} адам қарап отыр`, `Сейчас смотрят ${count} человек`, `${count} people viewing now`)}
      </span>
      <span className="rounded-full border px-2 text-xs text-muted-foreground">{tr("демо", "демо", "demo")}</span>
    </p>
  )
}

export function DemoViewers() {
  return import.meta.env.DEV ? <Counter /> : null
}
