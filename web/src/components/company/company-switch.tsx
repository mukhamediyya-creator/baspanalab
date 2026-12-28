import { NavLink } from "react-router"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const COMPANIES = [
  { to: "/gbg", name: "GBG" },
  { to: "/nak", name: "NAK" },
]

/** Moves between the company pages, which share one layout. */
export function CompanySwitch() {
  const { tr } = useI18n()
  const links = [...COMPANIES, { to: "/compare", name: tr("Салыстыру", "Сравнить", "Compare") }]
  return (
    <nav aria-label={tr("Компаниялар", "Компании", "Companies")} className="flex flex-wrap gap-2 pb-6">
      {links.map((company) => (
        <NavLink
          key={company.to}
          to={company.to}
          className={({ isActive }) =>
            cn(
              "inline-flex h-11 items-center rounded-4xl border px-6 font-semibold transition-colors",
              isActive ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
            )
          }
        >
          {company.name}
        </NavLink>
      ))}
    </nav>
  )
}
