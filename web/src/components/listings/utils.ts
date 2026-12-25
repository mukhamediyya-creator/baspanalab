/** Only https links from the database may be opened. */
export function safeUrl(value: string | undefined) {
  try {
    const url = new URL(value ?? "")
    return url.protocol === "https:" ? url.href : null
  } catch {
    return null
  }
}

export const hostName = (url: string) => new URL(url).hostname.replace(/^www\./, "")

/** "2026-11-21" is a calendar day, not a moment: read it in local time so it never shifts by a day. */
export const calendarDay = (value: string) => `${value}T00:00:00`

/** Database texts write "43,65 м²"; the site writes "43.65 m²". Thousands such as 1,000,000 stay as they are. */
export const siteNumbers = (text: string) => text.replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").replaceAll("м²", "m²")
