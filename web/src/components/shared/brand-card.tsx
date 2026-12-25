import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** The one deep-green surface on a page. Use it for the answer people came for, once per page. */
export function BrandCard({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "relative isolate flex flex-col gap-6 overflow-hidden rounded-4xl bg-brand p-6 text-brand-foreground sm:p-8",
        className
      )}
      {...props}
    />
  )
}
