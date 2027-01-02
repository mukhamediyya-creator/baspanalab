import { cn } from "cn"
import { Loader2Icon } from "@/components/icons"
import { useI18n } from "@/lib/i18n"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  const { tr } = useI18n()
  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label={tr("Жүктелуде", "Загрузка", "Loading")}
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
