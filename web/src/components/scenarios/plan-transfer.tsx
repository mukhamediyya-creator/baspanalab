import { DownloadIcon, UploadIcon } from "@/components/icons"
import { useRef } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { PLAN_LIMIT, PLAN_PATHS, usePlans, validPlan, writePlans, type Plan } from "@/lib/plans"

const MAX_BYTES = 512 * 1024

function download(plans: Plan[]) {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: 1, plans }, null, 2)], { type: "application/json" }))
  const link = document.createElement("a")
  link.href = url
  link.download = "BaspanaLab-plans.json"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function parse(text: string): Plan[] | null {
  try {
    const file = JSON.parse(text) as { version?: unknown; plans?: unknown } | null
    if (file?.version !== 1 || !Array.isArray(file.plans) || !file.plans.length) return null
    // hasOwn: validPlan accepts names every object inherits, such as "toString".
    return file.plans.every((plan) => validPlan(plan) && Object.hasOwn(PLAN_PATHS, plan.page)) ? (file.plans as Plan[]) : null
  } catch {
    return null
  }
}

/** Move plans between devices as a JSON file. */
export function PlanTransfer() {
  const { t, tr } = useI18n()
  const plans = usePlans()
  const input = useRef<HTMLInputElement>(null)

  async function load(file: File) {
    if (file.size > MAX_BYTES)
      return toast.error(
        tr(
          "Файл 512 КБ-тан үлкен. Осы беттен жүктелген файлды таңдаңыз.",
          "Файл больше 512 КБ. Выберите файл, скачанный на этой странице.",
          "The file is larger than 512 KB. Choose one downloaded from this page."
        )
      )
    const added = parse(await file.text().catch(() => ""))
    if (!added)
      return toast.error(t("invalidFile"), {
        description: tr(
          "Осы беттен жүктелген JSON файлын таңдаңыз.",
          "Выберите файл JSON, скачанный на этой странице.",
          "Choose a JSON file downloaded from this page."
        ),
      })
    if (added.length + plans.length > PLAN_LIMIT)
      return toast.error(tr("30 сценарийден артық сақтауға болмайды.", "Можно хранить до 30 сценариев.", "You can keep up to 30 plans."), {
        description: tr(
          `Файлда ${added.length}, мұнда ${plans.length} сценарий бар. Артығын өшіріңіз.`,
          `В файле ${added.length}, здесь уже ${plans.length}. Удалите лишние.`,
          `The file has ${added.length} and you already have ${plans.length}. Delete some first.`
        ),
      })
    if (!writePlans([...plans, ...added.map((plan) => ({ ...plan, id: crypto.randomUUID() }))])) return toast.error(t("storageError"))
    toast.success(tr(`Қосылған сценарий саны: ${added.length}`, `Добавлено сценариев: ${added.length}`, `Plans added: ${added.length}`))
  }

  return (
    <>
      <Button variant="outline" size="lg" className="h-11" disabled={!plans.length} onClick={() => download(plans)}>
        <DownloadIcon data-icon="inline-start" />
        {t("export")}
      </Button>
      <Button variant="outline" size="lg" className="h-11" onClick={() => input.current?.click()}>
        <UploadIcon data-icon="inline-start" />
        {t("import")}
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label={t("import")}
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Clearing the field lets the same file be chosen again.
          event.target.value = ""
          if (file) void load(file)
        }}
      />
    </>
  )
}
