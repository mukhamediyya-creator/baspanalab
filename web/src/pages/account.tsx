import { CheckIcon, LogOutIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { AuthCard, type AuthMode } from "@/components/account/auth-card"
import { ChangePassword } from "@/components/account/change-password"
import { DeleteAccount } from "@/components/account/delete-account"
import { errorCode, errorText } from "@/components/account/messages"
import { ProfileCard } from "@/components/account/profile-card"
import { ProfileForm } from "@/components/account/profile-form"
import { Page, PageHeader } from "@/components/shared/page"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { signOut, useAccount, type User } from "@/lib/account"
import { useI18n } from "@/lib/i18n"
import { usePlans } from "@/lib/plans"

/** What signing up gives and what it never asks for. */
function AccountFacts() {
  const { tr } = useI18n()
  const facts = [
    tr(
      "Табысыңыз, жинағыңыз, жасыңыз, қалаңыз, отбасы жағдайыңыз және сценарийлеріңіз сақталады.",
      "Сохраняются доход, накопления, возраст, город, семейное положение и сценарии.",
      "Your income, savings, age, city, family status and plans are saved."
    ),
    tr(
      "Ипотека іріктеу бетінде бұл деректер өзі толтырылады.",
      "На странице подбора ипотеки эти данные подставляются сами.",
      "The mortgage matcher is filled in with them for you."
    ),
    tr("ИИН мен телефон сұралмайды.", "ИИН и телефон мы не спрашиваем.", "We never ask for an IIN or phone."),
    tr(
      "Тіркелгіні деректерімен бірге кез келген уақытта жоя аласыз.",
      "Аккаунт вместе с данными можно удалить в любой момент.",
      "You can delete the account with its data at any time."
    ),
  ]
  return (
    <section className="flex max-w-lg flex-col gap-5 lg:pt-6">
      <h2 className="text-2xl font-semibold tracking-tight">{tr("Тіркелгі не береді", "Что даёт аккаунт", "What an account gives you")}</h2>
      <ul className="flex flex-col gap-4">
        {facts.map((fact) => (
          <li key={fact} className="flex items-start gap-3">
            <CheckIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            {fact}
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground">
        {tr(
          "Калькуляторлардың бәрі тіркелмей-ақ жұмыс істейді.",
          "Все калькуляторы работают и без аккаунта.",
          "Every calculator works without an account too."
        )}
      </p>
    </section>
  )
}

function Cabinet({ user, onSession, onDeleted }: { user: User; onSession: () => void; onDeleted: () => void }) {
  const { tr } = useI18n()
  const plans = usePlans()
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <ProfileCard user={user} />
      <div className="flex flex-col gap-10">
        <ProfileForm user={user} onSession={onSession} />
        <section className="flex flex-col items-start gap-3 px-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex max-w-md flex-col gap-1">
            <h2 className="text-lg font-semibold">
              {tr(`Сақталған сценарийлер: ${plans.length}`, `Сохранённые сценарии: ${plans.length}`, `Saved plans: ${plans.length}`)}
            </h2>
            <p className="text-sm text-muted-foreground">
              {tr(
                "Олар аккаунтта сақталады: басқа құрылғыдан кірсеңіз де көрінеді.",
                "Они хранятся в аккаунте и видны на всех ваших устройствах.",
                "They are kept in your account and show on all your devices."
              )}
            </p>
          </div>
          <Button asChild variant="secondary" className="h-11 px-4">
            <Link to="/scenarios">{tr("Сценарийлерді ашу", "Открыть сценарии", "Open plans")}</Link>
          </Button>
        </section>
        {user.hasPassword ? (
          <ChangePassword email={user.username} onSession={onSession} />
        ) : (
          <p className="px-6 text-sm text-muted-foreground">
            {tr(
              "Сіз Google арқылы кіресіз, сондықтан бұл тіркелгіде пароль жоқ.",
              "Вы входите через Google, поэтому у этого аккаунта нет пароля.",
              "You sign in with Google, so this account has no password."
            )}
          </p>
        )}
        <DeleteAccount onSession={onSession} onDeleted={onDeleted} />
      </div>
    </div>
  )
}

export default function Account() {
  const i18n = useI18n()
  const { tr } = i18n
  const { user, loaded } = useAccount()
  const [mode, setMode] = useState<AuthMode>("login")
  const [notice, setNotice] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  const register = mode === "register"
  const name = tr("Жеке кабинет", "Личный кабинет", "My account")

  // The form disappears after signing in or out, so the page itself takes the focus.
  const shown = useRef<string | null>(null)
  const current = loaded ? (user?.username ?? "") : null
  useEffect(() => {
    if (shown.current !== null && current !== null && shown.current !== current) {
      document.getElementById("content")?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: "instant" })
    }
    shown.current = current
  }, [current])

  const session = () => {
    setMode("login")
    setNotice("session")
  }
  async function leave() {
    setLeaving(true)
    setNotice(null)
    try {
      await signOut()
      setMode("login")
    } catch (reason) {
      toast.error(errorText(errorCode(reason), i18n))
    } finally {
      setLeaving(false)
    }
  }

  if (!loaded)
    return (
      <Page>
        <PageHeader title={name} description={tr("Жүктелуде…", "Загрузка…", "Loading…")} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-hidden>
          <Skeleton className="h-96 rounded-4xl" />
          <Skeleton className="h-96 rounded-4xl" />
        </div>
      </Page>
    )
  if (!user)
    return (
      <Page>
        <PageHeader
          title={register ? tr("Тіркелу", "Регистрация", "Sign up") : tr("Кіру", "Вход", "Sign in")}
          tab={name}
          description={tr(
            "Тіркелсеңіз, деректеріңіз сақталып, ипотека іріктеу бетінде өзі толтырылады.",
            "С аккаунтом ваши данные сохраняются и сами подставляются на странице подбора ипотеки.",
            "With an account your data is saved and pre-filled on the mortgage check page."
          )}
        />
        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
          <AuthCard
            mode={mode}
            onMode={(next) => {
              setNotice(null)
              setMode(next)
            }}
            notice={notice}
          />
          <AccountFacts />
        </div>
      </Page>
    )
  return (
    <Page>
      <PageHeader title={name} description={tr("Сіздің профиліңіз бен деректеріңіз.", "Ваш профиль и данные.", "Your profile and data.")}>
        <Button variant="outline" className="h-11 px-4" disabled={leaving} onClick={() => void leave()}>
          <LogOutIcon data-icon="inline-start" />
          {tr("Шығу", "Выйти", "Sign out")}
        </Button>
      </PageHeader>
      <Cabinet
        key={user.username}
        user={user}
        onSession={session}
        onDeleted={() => {
          setNotice(null)
          setMode("register")
        }}
      />
    </Page>
  )
}
