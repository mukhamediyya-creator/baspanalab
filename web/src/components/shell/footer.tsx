import { Link } from "react-router"
import { Logo } from "@/components/shell/header"
import { COMPANIES, MARKET, TOOLS } from "@/components/shell/nav"
import { useI18n } from "@/lib/i18n"

export function Footer() {
  const { tr, pick } = useI18n()
  const link = "wrap-break-word text-brand-muted underline-offset-4 hover:text-brand-foreground hover:underline"
  return (
    <footer className="bg-brand text-brand-foreground" data-print="hide">
      <div className="basqur" aria-hidden />
      <div className="mx-auto grid w-full max-w-7xl grid-cols-2 gap-x-4 gap-y-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:gap-10">
        <div className="flex max-w-xs flex-col gap-3 max-lg:col-span-2">
          <Logo />
          <p className="text-brand-muted">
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
          <nav key={title} aria-label={title} className="flex min-w-0 flex-col gap-3">
            <span className="text-lg font-bold">{title}</span>
            {items.map((item) => (
              <Link key={item.to} to={item.to} className={link}>
                {pick(item.label)}
              </Link>
            ))}
          </nav>
        ))}
        <nav aria-label={tr("Құқықтық ақпарат", "Правовая информация", "Legal")} className="flex min-w-0 flex-col gap-3">
          <span className="text-lg font-bold">БаспанаLab</span>
          <Link to="/for-developers" className={link}>
            {tr("Құрылыс компанияларына", "Застройщикам", "For developers")}
          </Link>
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
      {/* Our name, as wide as the page, sinking into its lower edge. */}
      <div className="overflow-hidden" aria-hidden>
        <span className="block h-[0.62em] text-center text-[16.4vw] leading-[0.86] font-bold tracking-[-0.05em] whitespace-nowrap text-brand-foreground/12 select-none">
          БаспанаLab
        </span>
      </div>
    </footer>
  )
}
