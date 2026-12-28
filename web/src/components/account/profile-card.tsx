import { Link } from "react-router"
import { cityOptions, labelOf, maritalOptions } from "@/components/account/options"
import { BrandCard } from "@/components/shared/brand-card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import type { User } from "@/lib/account"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Who is signed in and what is saved about them. */
export function ProfileCard({ user }: { user: User }) {
  const i18n = useI18n()
  const { tr, money, years, date } = i18n
  const { income, savings, age, city, marital } = user.profile
  const named = !!user.firstName && !!user.lastName
  const initials = (named ? user.firstName[0] + user.lastName[0] : user.username.slice(0, 2)).toUpperCase()
  const facts: [string, string | undefined][] = [
    [tr("Айлық табыс", "Доход в месяц", "Monthly income"), income == null ? undefined : money(income)],
    [tr("Жинақ", "Накопления", "Savings"), savings == null ? undefined : money(savings)],
    [tr("Жасы", "Возраст", "Age"), age == null ? undefined : tr(`${age} жас`, years(age), String(age))],
    [tr("Қала", "Город", "City"), labelOf(cityOptions(i18n), city)],
    [tr("Отбасы жағдайы", "Семейное положение", "Family status"), labelOf(maritalOptions(i18n), marital)],
  ]
  const filled = facts.some(([, value]) => value !== undefined)
  return (
    <BrandCard>
      <div className="flex items-center gap-4">
        <Avatar className="size-16" aria-hidden>
          <AvatarFallback className="bg-lime text-xl font-bold text-lime-foreground">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight break-words">
            {named ? `${user.firstName} ${user.lastName}` : user.username}
          </h2>
          <p className="break-words text-brand-muted">{user.username.includes("@") ? user.username : `@${user.username}`}</p>
        </div>
      </div>
      <dl className="flex flex-col divide-y divide-brand-foreground/15">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-3 first:pt-0 last:pb-0">
            <dt className="text-brand-muted">{label}</dt>
            <dd className={cn("tabular-nums", value ? "font-semibold" : "text-brand-muted")}>
              {value ?? tr("жазылмаған", "не указано", "not set")}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3">
        <Button asChild size="lg" className="h-12 bg-lime text-base text-lime-foreground hover:bg-lime/85">
          <Link to="/matcher">{tr("Ипотеканы тексеру", "Проверить ипотеку", "Check my mortgage")}</Link>
        </Button>
        <p className="text-sm text-brand-muted">
          {filled
            ? tr(
                "Осы деректер іріктеу бетінде өзі толтырылады.",
                "Эти данные сами подставятся на странице подбора.",
                "These details are filled in on the matcher page for you."
              )
            : tr(
                "Деректеріңізді жазсаңыз, іріктеу бетінде өзі толтырылады.",
                "Заполните данные, и они сами подставятся на странице подбора.",
                "Add your details and the matcher page will be filled in for you."
              )}
        </p>
      </div>
      {user.createdAt ? (
        <p className="text-sm text-brand-muted">
          {tr("Тіркелген күні", "Дата регистрации", "Member since")}: {date(user.createdAt)}
        </p>
      ) : null}
    </BrandCard>
  )
}
