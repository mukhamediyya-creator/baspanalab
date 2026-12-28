import { AccountError } from "@/lib/account"
import type { I18n } from "@/lib/i18n"

type Text = readonly [string, string, string]

/** What each error code of the server means for the visitor. */
const ERRORS: Record<string, Text> = {
  email: ["Email дұрыс жазылмаған.", "Проверьте адрес почты.", "Check the e-mail address."],
  password: [
    "Пароль кемінде 8 таңба болсын. Email-ге ұқсас немесе 12345678 сияқты оңай пароль болмайды.",
    "Пароль не короче 8 символов. Нельзя повторять почту или брать простой, вроде 12345678.",
    "At least 8 characters. It cannot repeat your e-mail or be an easy one such as 12345678.",
  ],
  name: ["Аты мен тегіңізді әріппен жазыңыз.", "Напишите имя и фамилию буквами.", "Enter your first and last name using letters."],
  consent: [
    "Құпиялылық саясатымен келісуді белгілеңіз.",
    "Отметьте согласие с политикой конфиденциальности.",
    "Please accept the privacy policy.",
  ],
  taken: ["Бұл email тіркелген. «Кіру» бөлімін ашыңыз.", "Эта почта уже зарегистрирована. Войдите.", "That e-mail is already registered. Sign in."],
  credentials: ["Email немесе пароль дұрыс емес.", "Неверная почта или пароль.", "Wrong e-mail or password."],
  google: [
    "Google арқылы кіру болмады. Қайталап көріңіз.",
    "Не удалось войти через Google. Попробуйте ещё раз.",
    "Google sign-in did not work. Try again.",
  ],
  "password-account": [
    "Бұл email парольмен тіркелген. Email мен паролiңiздi жазыңыз.",
    "Эта почта зарегистрирована с паролем. Войдите по почте и паролю.",
    "This e-mail has a password account. Sign in with your e-mail and password.",
  ],
  limit: ["Әрекет тым көп. Біраздан кейін қайталаңыз.", "Слишком много попыток. Повторите позже.", "Too many attempts. Try again later."],
  session: ["Қайта кіріңіз.", "Войдите заново.", "Please sign in again."],
  profile: [
    "Деректерді тексеріңіз: мән шектен тыс.",
    "Проверьте данные: значение вне диапазона.",
    "Check your data: a value is out of range.",
  ],
  network: ["Серверге қосылу мүмкін болмады.", "Не удалось связаться с сервером.", "Could not reach the server."],
}

/** Unknown codes are shown as a connection problem, never as raw server text. */
export const errorCode = (error: unknown) => {
  const code = error instanceof AccountError ? error.message : "network"
  return code.split(":")[0] in ERRORS ? code : "network"
}
export const errorText = (code: string, { pick }: Pick<I18n, "pick">) => pick(ERRORS[code.split(":")[0]] ?? ERRORS.network)
