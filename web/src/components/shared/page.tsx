import { useEffect, type ReactNode } from "react"
import { Link } from "react-router"
import { ArrowLeftIcon } from "@/components/icons"
import { Sun } from "@/components/shared/sun"
import { cn } from "@/lib/utils"

/** The only h1 on a page. It also names the browser tab. */
export function PageTitle({ tab, children }: { tab?: string; children: string }) {
  useEffect(() => {
    document.title = `${tab ?? children} · БаспанаLab`
  }, [tab, children])
  return <h1 className="text-4xl leading-[1.04] sm:text-5xl lg:text-6xl">{children}</h1>
}

/** The top of every page except the home page: the same morning sky, so that the whole site is one place. */
export function PageBand({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "sky-panel relative isolate overflow-hidden rounded-2xl px-5 py-7 sm:rounded-3xl sm:px-9 sm:py-10 print:bg-none",
        className
      )}
    >
      <Sun className="pointer-events-none absolute -top-36 -right-28 -z-10 w-[34rem] opacity-60 max-sm:-top-24 max-sm:-right-40 max-sm:w-96" />
      {children}
    </div>
  )
}

/** Page title block: the h1, one line about the page and its actions. */
export function PageHeader({
  title,
  description,
  tab,
  back,
  mark,
  children,
}: {
  title: string
  description?: ReactNode
  tab?: string
  /** The list this page was opened from. */
  back?: { to: string; label: string }
  /** The logo of the company the page is about. */
  mark?: ReactNode
  children?: ReactNode
}) {
  return (
    <PageBand className="mb-8 lg:mb-10">
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex max-w-3xl flex-col items-start gap-3">
          {back ? (
            <Link
              to={back.to}
              data-print="hide"
              className="-mt-2 inline-flex min-h-11 items-center gap-2 rounded-md font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring"
            >
              <ArrowLeftIcon className="size-4" />
              {back.label}
            </Link>
          ) : null}
          {mark ? <div className="pb-2">{mark}</div> : null}
          <PageTitle tab={tab}>{title}</PageTitle>
          {description ? <p className="max-w-2xl text-lg text-foreground/85">{description}</p> : null}
        </div>
        {children ? (
          <div
            className="flex flex-wrap gap-2 lg:shrink-0 lg:flex-nowrap [&_[data-variant=outline]]:border-transparent [&_[data-variant=outline]]:bg-card [&_[data-variant=outline]]:hover:bg-field"
            data-print="hide"
          >
            {children}
          </div>
        ) : null}
      </header>
    </PageBand>
  )
}

export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 pt-4 pb-24 sm:px-6 lg:pt-6", className)}>{children}</div>
}

export function SectionTitle({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 className="text-2xl leading-tight sm:text-3xl">{title}</h2>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  )
}
