import { CircleAlertIcon } from "@/components/icons"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

/** The database did not answer: says so and offers to try again. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t, tr } = useI18n()
  return (
    <Alert variant="destructive">
      <CircleAlertIcon aria-hidden />
      <AlertTitle>{t("loadError")}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {tr(
          "Интернет байланысын тексеріп, қайта көріңіз.",
          "Проверьте интернет и попробуйте ещё раз.",
          "Check your connection and try again."
        )}
        <Button variant="outline" className="h-11 text-foreground" onClick={onRetry}>
          {t("retry")}
        </Button>
      </AlertDescription>
    </Alert>
  )
}
