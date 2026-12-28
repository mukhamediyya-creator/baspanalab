import { MessageCircleIcon, PhoneIcon } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { cn } from "@/lib/utils"

/** Opens a WhatsApp chat with the message already typed; the visitor still presses send. */
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`

/** A speech bubble with a handset in it. White on this green stays readable. */
export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid size-6 shrink-0 place-items-center", className)} aria-hidden>
      <MessageCircleIcon className="size-full" />
      <PhoneIcon className="absolute size-[42%] fill-current" />
    </span>
  )
}
/** A greeting that says where the visitor came from, with or without a development's name. */
export function useChat() {
  const { tr } = useI18n()
  return (number: string, project?: string) =>
    whatsappLink(
      number,
      `${tr("Сәлеметсіз бе! БаспанаLab сайтынан жазып тұрмын.", "Здравствуйте! Пишу с сайта БаспанаLab.", "Hello! I am writing from the BaspanaLab website.")} ${
        project
          ? tr(
              `«${project}» кешені бойынша кеңес керек.`,
              `Нужна консультация по ЖК «${project}».`,
              `I would like advice about ${project}.`
            )
          : tr("Пәтер бойынша кеңес керек.", "Нужна консультация по квартире.", "I would like advice about a flat.")
      }`
    )
}
export const WHATSAPP_COLOURS = "bg-[#0f7a6d] text-white hover:bg-[#0b6157]"

/** Chat and call, always within reach on a company page. */
export function ContactDock({ company, chat, phone }: { company: string; chat: string; phone: string }) {
  const { tr } = useI18n()
  const button = "grid size-13 place-items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring"
  return (
    <div
      className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex flex-col gap-2 rounded-full border bg-card p-1.5 shadow-lg"
      data-print="hide"
    >
      <a
        href={chat}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(button, WHATSAPP_COLOURS)}
        aria-label={tr(`${company}-ке WhatsApp-та жазу`, `Написать ${company} в WhatsApp`, `Message ${company} on WhatsApp`)}
      >
        <WhatsAppIcon className="size-7" />
      </a>
      <a
        href={phone}
        className={cn(button, "bg-secondary text-secondary-foreground hover:bg-muted")}
        aria-label={tr(`${company}-ке қоңырау шалу`, `Позвонить в ${company}`, `Call ${company}`)}
      >
        <PhoneIcon className="size-6" aria-hidden />
      </a>
    </div>
  )
}
