import { useI18n } from "@/lib/i18n"

/** Name of the X button for screen readers, in the visitor's language. */
export function CloseLabel() {
  return useI18n().tr("Жабу", "Закрыть", "Close")
}
