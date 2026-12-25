import { AccountError } from "@/lib/account"
import type { I18n } from "@/lib/i18n"

type Text = readonly [string, string, string]

/** What each error code of the server means for the visitor. */
const ERRORS: Record<string, Text> = {
  username: ["Ник 3–24 таңба: әріп, сан, _ . -", "Ник 3–24 символа: буквы, цифры, _ . -", "Nickname: 3–24 letters, digits, _ . -"],
  password: [
    "Пароль кемінде 8 таңба болсын және никпен бірдей болмасын.",
    "Пароль не короче 8 символов и не совпадает с ником.",
    "Password needs at least 8 characters and must differ from the nickname.",
  ],
  name: ["Аты мен тегіңізді әріппен жазыңыз.", "Напишите имя и фамилию буквами.", "Enter your first and last name using letters."],
  consent: [
    "Құпиялылық саясатымен келісуді белгілеңіз.",
    "Отметьте согласие с политикой конфиденциальности.",
    "Please accept the privacy policy.",
  ],
  taken: ["Бұл ник бос емес.", "Этот ник уже занят.", "That nickname is taken."],
  credentials: ["Ник немесе пароль дұрыс емес.", "Неверный ник или пароль.", "Wrong nickname or password."],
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
