import { BookmarkPlusIcon, LinkIcon, PrinterIcon } from "@/components/icons"
import { useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/lib/i18n"
import { currentValues, savePlan, shareLink, usePlanSync, type PlanPage } from "@/lib/plans"

/** Save, share and print the numbers on the page. */
export function PageActions({
  page,
  name,
  rulesVersion,
  share = true,
  disabled,
}: {
  page: PlanPage
  name: string
  rulesVersion?: string
  share?: boolean
  disabled?: boolean
}) {
  const { tr, lang, date } = useI18n()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const { owner } = usePlanSync()
  const invalid = () =>
    toast.error(tr("Алдымен өрістерді дұрыс толтырыңыз.", "Сначала заполните поля правильно.", "Fill in the fields correctly first."))

  async function copy() {
    const link = shareLink(page, lang)
    if (!link) return invalid()
    try {
      await navigator.clipboard.writeText(link)
      toast.success(tr("Сілтеме көшірілді", "Ссылка скопирована", "Link copied"), {
        description: tr(
          "Сілтемені алған адам сандарыңызды көреді.",
          "Тот, кому вы её отправите, увидит ваши числа.",
          "Anyone you send it to will see your numbers."
        ),
      })
    } catch {
      window.prompt(tr("Сілтемені көшіріңіз", "Скопируйте ссылку", "Copy the link"), link)
    }
  }
  function save() {
    const result = savePlan(title.trim(), page, rulesVersion)
    if (result === "invalid") return invalid()
    if (result === "limit")
      return toast.error(
        tr(
          "30 сценарийден артық сақтауға болмайды. Ескісін өшіріңіз.",
          "Можно хранить до 30 сценариев. Удалите старый.",
          "You can keep up to 30 plans. Delete an old one."
        )
      )
    if (result === "blocked")
      return toast.error(
        tr("Браузер деректерді сақтауға рұқсат бермеді.", "Браузер запретил сохранять данные.", "The browser refused to store data.")
      )
    setOpen(false)
    toast.success(tr("Сценарий сақталды", "Сценарий сохранён", "Plan saved"), {
      action: (
        <Button asChild size="sm" variant="secondary">
          <Link to="/scenarios">{tr("Ашу", "Открыть", "Open")}</Link>
        </Button>
      ),
    })
  }

  return (
    <>
      {share ? (
        <>
          <Button variant="outline" className="h-11 px-4" onClick={() => void copy()}>
            <LinkIcon data-icon="inline-start" />
            {tr("Сілтемені көшіру", "Скопировать ссылку", "Copy link")}
          </Button>
          <Button variant="outline" className="h-11 px-4" onClick={() => (currentValues(page) ? window.print() : invalid())}>
            <PrinterIcon data-icon="inline-start" />
            {tr("Басып шығару", "Печать", "Print")}
          </Button>
        </>
      ) : null}
      <Button
        variant="outline"
        className="h-11 px-5"
        disabled={disabled}
        onClick={() => {
          if (!currentValues(page)) return invalid()
          setTitle(`${name}, ${date(Date.now())}`.slice(0, 80))
          setOpen(true)
        }}
      >
        <BookmarkPlusIcon data-icon="inline-start" />
        {tr("Сақтау", "Сохранить", "Save")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form
            className="contents"
            onSubmit={(event) => {
              event.preventDefault()
              if (title.trim()) save()
            }}
          >
            <DialogHeader>
              <DialogTitle>{tr("Сценарийді сақтау", "Сохранить сценарий", "Save this plan")}</DialogTitle>
              <DialogDescription>
                {owner
                  ? tr("Аккаунтыңызға сақталады.", "Сохранится в вашем аккаунте.", "Saved to your account.")
                  : tr("Тек осы браузерде сақталады.", "Хранится только в этом браузере.", "Stored only in this browser.")}
              </DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="plan-name">{tr("Атауы", "Название", "Name")}</FieldLabel>
              <Input
                id="plan-name"
                value={title}
                maxLength={80}
                required
                autoComplete="off"
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {tr("Болдырмау", "Отмена", "Cancel")}
              </Button>
              <Button type="submit" disabled={!title.trim()}>
                {tr("Сақтау", "Сохранить", "Save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
