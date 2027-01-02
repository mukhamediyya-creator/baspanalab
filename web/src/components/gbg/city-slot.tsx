import type { ComponentType } from "react"

type City = { CityLink: ComponentType<{ slug: string }>; CitySection: ComponentType<{ slug: string; name: string }> }

/** The 3D district is kept on the owner's computer only: `components/gbg/city` is not in the repository.
 *  Where it is missing, and in every published build, these two show nothing. */
const found = import.meta.env.DEV ? import.meta.glob<City>("./city/city-section.tsx", { eager: true }) : {}
const city = Object.values(found)[0]

export function CityLink({ slug }: { slug: string }) {
  return city ? <city.CityLink slug={slug} /> : null
}
export function CitySection({ slug, name }: { slug: string; name: string }) {
  return city ? <city.CitySection slug={slug} name={name} /> : null
}
