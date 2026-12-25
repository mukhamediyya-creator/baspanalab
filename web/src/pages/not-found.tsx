import { Link } from "react-router"
import { Page, PageHeader } from "@/components/shared/page"
import { TOOLS } from "@/components/shell/nav"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"

export default function NotFound() {
  const { tr, pick } = useI18n()
  return (
    <Page className="max-w-3xl">
      <PageHeader
        title={tr("Мұндай бет жоқ", "Такой страницы нет", "This page does not exist")}
        description={tr(
          "Мекенжай қате терілген немесе бет көшірілген болуы мүмкін. Басты беттен немесе мына құралдардың бірінен бастаңыз.",
          "Возможно, в адресе опечатка или страницу перенесли. Начните с главной или с одного из инструментов.",
          "The address may be mistyped, or the page has moved. Start from the home page or one of these tools."
        )}
      />
      <Button asChild size="lg" className="h-11 px-5">
        <Link to="/">{tr("Басты бетке өту", "На главную", "Go to the home page")}</Link>
      </Button>
      <nav aria-label={tr("Құралдар", "Инструменты", "Tools")} className="mt-10">
        <ul className="flex flex-col divide-y border-y">
          {TOOLS.map((tool) => (
            <li key={tool.to}>
              <Link
                to={tool.to}
                className="group flex min-h-14 flex-col justify-center gap-0.5 rounded-xl py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <span className="font-semibold underline-offset-4 group-hover:underline">{pick(tool.label)}</span>
                <span className="text-sm text-muted-foreground">{pick(tool.hint)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </Page>
  )
}
