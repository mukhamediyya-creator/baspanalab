import type { ReactNode } from "react"
import { companyMark, initials } from "@/core/companies.js"
import { cn } from "@/lib/utils"

const sizes = {
  sm: ["size-8 rounded-sm p-1 text-[11px]", "h-8 w-20 rounded-sm px-1.5 py-1"],
  md: ["size-11 rounded-md p-1.5 text-sm", "h-11 w-28 rounded-md px-2.5 py-1.5"],
  lg: ["size-14 rounded-lg p-2 text-base", "h-14 w-36 rounded-lg px-3 py-2"],
}

/** Official mark, or initials when there is no file. Decorative: always put the name next to it. */
export function CompanyLogo({ name, size = "md", className }: { name: string; size?: keyof typeof sizes; className?: string }) {
  const mark = companyMark(name)
  if (!mark)
    return (
      <span
        aria-hidden
        className={cn("grid shrink-0 place-items-center bg-secondary font-bold text-secondary-foreground", sizes[size][0], className)}
      >
        {initials(name)}
      </span>
    )
  return (
    <span
      className={cn(
        // Marks are drawn for a white background, so the tile stays white in dark mode too.
        "grid shrink-0 grid-cols-1 grid-rows-1 place-items-center overflow-hidden ring-1 ring-foreground/10",
        mark.dark ? "bg-[#0a5c3a]" : "bg-white",
        sizes[size][mark.wide ? 1 : 0],
        className
      )}
    >
      <img src={mark.file} alt="" loading="lazy" decoding="async" className="size-full object-contain" />
    </span>
  )
}

export function Company({
  name,
  label,
  size = "sm",
  className,
}: {
  name: string
  label?: ReactNode
  size?: keyof typeof sizes
  className?: string
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      <CompanyLogo name={name} size={size} />
      <span className="min-w-0 truncate">{label ?? name}</span>
    </span>
  )
}
