import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Why GBG stands first. The owner asked for no badges on the cards, so this one plain line says it wherever GBG is pinned. */
export function PartnerNote({ className }: { className?: string }) {
  const { tr } = useI18n()
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      {tr(
        "БаспанаLab GBG-мен бірге жұмыс істейді, сондықтан GBG үйлері бірінші тұр.",
        "БаспанаLab работает вместе с GBG, поэтому дома GBG стоят первыми.",
        "BaspanaLab works with GBG, so GBG homes come first."
      )}
    </p>
  )
}
