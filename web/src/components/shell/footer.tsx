import { Link } from "react-router"
import { Logo } from "@/components/shell/header"
import { COMPANIES, MARKET, TOOLS } from "@/components/shell/nav"
import { useI18n } from "@/lib/i18n"

export function Footer() {
  const { tr, pick } = useI18n()
  const link = "text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
  return (
    <footer className="border-t bg-card" data-print="hide">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div className="flex max-w-xs flex-col gap-3">
          <Logo />
          <p className="text-sm text-muted-foreground">
            {tr(
              "Қазақстанда үй алуға арналған есептеу құралдары. Банк ұсынысы немесе қаржылық кеңес емес.",
              "Инструменты расчёта для покупки жилья в Казахстане. Не предложение банка и не финансовая консультация.",
              "Calculators for buying a home in Kazakhstan. Not a bank offer or financial advice."
            )}
          </p>
        </div>
        {(
          [
            [tr("Құралдар", "Инструменты", "Tools"), TOOLS],
            [tr("Нарық", "Рынок", "Market"), MARKET],
            [tr("Компаниялар", "Компании", "Companies"), COMPANIES],
          ] as const
        ).map(([title, items]) => (
          <nav key={title} aria-label={title} className="flex flex-col gap-3 text-sm">
            <span className="font-semibold">{title}</span>
            {items.map((item) => (
              <Link key={item.to} to={item.to} className={link}>
                {pick(item.label)}
              </Link>
            ))}
          </nav>
        ))}
        <nav aria-label={tr("Құқықтық ақпарат", "Правовая информация", "Legal")} className="flex flex-col gap-3 text-sm">
          <span className="font-semibold">БаспанаLab</span>
          <Link to="/privacy" className={link}>
            {tr("Құпиялылық саясаты", "Политика конфиденциальности", "Privacy policy")}
          </Link>
          <Link to="/terms" className={link}>
            {tr("Пайдалану шарттары", "Условия использования", "Terms of use")}
          </Link>
          <Link to="/admin" className={link}>
            {tr("Сайтты басқару", "Управление сайтом", "Site admin")}
          </Link>
        </nav>
      </div>
    </footer>
  )
}
