import { useEffect, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Page title block. `title` is the only h1 on the page and also names the browser tab. */
export function PageHeader({
  title,
  description,
  tab,
  children,
}: {
  title: string
  description?: ReactNode
  tab?: string
  children?: ReactNode
}) {
  useEffect(() => {
    document.title = `${tab ?? title} · БаспанаLab`
  }, [tab, title])
  return (
    <header className="flex flex-col gap-5 pb-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-3xl flex-col gap-3">
        <h1 className="text-3xl leading-[1.1] font-semibold tracking-tight sm:text-4xl lg:text-5xl">{title}</h1>
        {description ? <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{description}</p> : null}
      </div>
      {children ? (
        <div className="flex flex-wrap gap-2" data-print="hide">
          {children}
        </div>
      ) : null}
    </header>
  )
}

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 pt-8 pb-20 sm:px-6 lg:pt-12", className)}>{children}</div>
}

export function SectionTitle({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  )
}
