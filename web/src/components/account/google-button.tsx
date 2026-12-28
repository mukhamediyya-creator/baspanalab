import { useEffect, useRef, useState } from "react"
import { useI18n } from "@/lib/i18n"

type GoogleId = {
  initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

// Google's script is fetched only when a page shows this button.
let loading: Promise<void> | null = null
function loadGoogle() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = "https://accounts.google.com/gsi/client"
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error("google"))
    }
    document.head.append(script)
  })
  return loading
}

/** Google's own "Continue with Google" button. It hands back a signed token, never a password. */
export function GoogleButton({ clientId, onCredential }: { clientId: string; onCredential: (credential: string) => void }) {
  const { lang, tr } = useI18n()
  const box = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  // The button is drawn once per language; the latest handler is read when Google answers.
  const handler = useRef(onCredential)
  useEffect(() => {
    handler.current = onCredential
  }, [onCredential])

  useEffect(() => {
    let gone = false
    loadGoogle().then(
      () => {
        const api = window.google?.accounts.id
        const parent = box.current
        if (gone || !api || !parent) return
        api.initialize({ client_id: clientId, callback: (response) => response.credential && handler.current(response.credential) })
        parent.replaceChildren()
        api.renderButton(parent, {
          type: "standard",
          theme: "outline",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          locale: lang,
          width: Math.min(400, parent.clientWidth),
        })
      },
      () => !gone && setFailed(true)
    )
    return () => {
      gone = true
    }
  }, [clientId, lang])

  if (failed)
    return (
      <p className="text-center text-sm text-muted-foreground">
        {tr(
          "Google батырмасы жүктелмеді. Email арқылы кіріңіз.",
          "Кнопка Google не загрузилась. Войдите по почте.",
          "The Google button did not load. Use your e-mail instead."
        )}
      </p>
    )
  // The light ground belongs to Google's frame, which would otherwise show a white box in dark mode.
  return <div ref={box} className="flex min-h-11 w-full justify-center scheme-light" />
}
