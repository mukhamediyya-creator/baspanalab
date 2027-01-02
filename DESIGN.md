# БаспанаLab design system

React 19, Vite, Tailwind v4 and shadcn/ui (`radix-luma` style). Code lives in `web/`.

## What the product is

People in Kazakhstan come here with one worry: can I afford a home, and what will it really cost? Every page answers one question with one number, then shows how that number is made. The visitor is often on a phone, reads Kazakh or Russian, and is not a finance person.

## Idea

One line through the whole site: what can I pay, and which home is that? `/homes` asks it (`components/home/picker.tsx`, state in `home/picks.ts`) and answers it, with GBG on top. The first screen leads there with one gold button; by the owner's decision of 1.1.2027 it has no picker of its own.

The home page follows a landing page the owner chose as a model on 1.1.2027, in our own colours. In order: `hero` (the promise over a morning sky, the house among four cards with real answers), `logos` (who sells homes in Astana, GBG first, then what we did about it), `features` (how we differ, a bento of tools that each hold a piece of their own data), `path` (four steps and the two GBG homes in a comparison table), `affordable-flat`, `figures` (what the site holds, joined by dashed lines to our mark; its map of Astana is drawn in our colours from OpenStreetMap by `scripts/astana-map.mjs` and asks no outside service), `start` (one call, to the GBG homes). By the owner's decision there is no list of developments, no picker, no worked matcher example, no "why trust us" block and no list of check dates on it; the dates stand on the pages of the tools. The model shows customer quotes and faces; we have none yet. Never fill that place with invented people. Every number comes from the data or from `core/site-facts.js`, which a test compares with the data, and the logos are introduced as companies that sell homes, never as clients or partners.

The drawn flat (`core/home3d.js`, plain canvas, no 3D library) is a Kazakh home: its largest room is the zal, with a carpet, a low table with korpe around it, folded korpe on a chest, a carpet and a dombyra on the wall. Furniture is in several calm colours, not one. On `/compare` a sum of money is turned into a real flat of each home (`flatFor` in `core/compare.js`, by the lowest published price of each size) and drawn with its real number of rooms; there the visitor can move and turn the furniture. A piece never stands in a wall, in a doorway or on another piece: it takes the nearest free place.

The one ornament is the basqur (`.basqur`, `public/ornament.svg`), the woven band that girdles a yurt and holds the home together. It opens the footer. Nowhere else, and no second ornament. Our sun, the mark of the site, rises behind the house and stands in the middle of `figures` and `start`.

## Colour

Warm cream, chosen by the owner. Tokens are in `web/src/index.css`. There is one palette, no dark theme. Never write raw colours in a page. Every colour has one job:

| Token | Use |
|---|---|
| `primary` | Terracotta. The one action to take next, links, the first chart series. Never a selected state |
| `chosen` | Dark brown. Whatever is selected: toggles, tabs, language |
| `brand` | The footer, `BrandCard` (the main answer, once per page), two dark tiles of the home page and the name of a GBG home on a map |
| `lime` | Gold. The one figure to remember |
| `card`, `field` | Work panels and inputs, lighter than the page |
| `secondary`, `muted`, `stage` | Quiet fills and picture backdrops |
| `success`, `warning`, `destructive` with `*-soft` | Status only, always with a word next to it |

WhatsApp keeps its own green, because people look for it. The house on the first screen, the drawn flat and the map pins use the same palette.

## Type

Golos Text for everything, drawn for Cyrillic and covering Kazakh letters. Page title 4xl to 6xl bold, section title 3xl (5xl on the home page), panel title lg, body base, support text sm. Nothing under 12px. Money is `1,000,000 ₸` everywhere and uses `tabular-nums`. Sentence case: no all-caps labels, no small label above a heading, no arrows or long dashes in text, no middle dots joining phrases.

## Shape

Corners grow with the size of the thing: 5px on marks, 10px on controls, 14px on panels and pictures, 18 to 28px on the tiles and frames of the home page. No pills. `shadow-lift` belongs to cards on the home page only; elsewhere a faint shadow under controls that float over the map, and under menus. The one gradient is the sky (`.sky`, `.sky-panel`): the first and the last block of the home page and the top of every other page.

Every other page starts under the same sky: `PageHeader` (or `PageBand` around a title with controls) in `components/shared/page.tsx`, with the sun in its corner, the way back and the company's mark inside. Nothing stands above it.

On a screen wider than 85rem the header of the home page is a tab cut into the sky (`.header-tab`); below the sky it becomes an ordinary bar.

## Layout

`Page` sets the width. Calculators: inputs on the left, the answer on the right and sticky; on phones the answer follows the inputs. Results never stand among the inputs.

Things people compare are rows, not cards: `hub/project-list.tsx` puts prices under each other. A heavy line opens a list, thin lines divide it. A development of our partner gets the full width: picture, facts, one next step. No rows of identical cards and no card in a card. The bento and the cards of the first screen are for the home page only, and each holds real data, never an icon or a mock-up.

Icons (`components/icons.tsx`, drawn for this site) are for controls only: close, search, open elsewhere. Never as decoration beside a heading, a list item or a menu entry, and no ticks as bullets.

## Components

Use `components/ui` first, then `components/shared`:

- `Page`, `PageHeader` (the only h1, sets the tab title), `SectionTitle`
- `NumberField` (money, percent, years; optional slider), `BankProgramSelect`, `BankProgramInfo`
- `BrandCard`, `AnimatedNumber`, `ShareBar`, `YearChart`, `CityAreas`, `Flat3D`
- `CompanyLogo`, `Company`, `PageActions` (share, print, save)

shadcn rules that matter here: `FieldGroup` and `Field` for forms, `ToggleGroup` for 2 to 5 options, `Select` for longer lists, `Alert` for messages, `Empty` for empty states, `Skeleton` for loading, `Badge` for status, full `Card` composition, `data-icon` on icons in buttons, `gap-*` instead of `space-*`, `size-*` for squares, `cn()` for conditions, a title in every dialog and sheet.

## 3D district

By the owner's decision the 3D district stays on their own computer: its code, data, script and test are listed in `.gitignore`, and `components/gbg/city-slot.tsx` shows nothing where they are missing.

`components/gbg/city` shows a development among the real streets, built from OpenStreetMap (`scripts/city-3d.mjs` bakes `public/city/*.json`). The light is a real sun and sky with a day and an evening; the ground takes its colour from a Sentinel-2 picture, traffic follows the real lanes, and the development has the façades of its renders. Everything runs at the size of the screen, so keep new detail in shaders and instances, not in separate meshes. three.js loads after the visitor taps the picture, never with the page.

## Map

`components/map/map.css` styles all that Leaflet draws; the home page has its own drawn map (`home/city-map.tsx`). Both follow the same rules, and `tests/map-style.test.mjs` checks them:

- Ground: `--map-land`, `-built`, `-wood`, `-park`, `-water`, `-street`, `-road` and `-rail` in `index.css`. `scripts/astana-map.mjs` paints with these tokens; the OpenStreetMap tiles are warmed towards them.
- Status: terracotta (`chart-1`) is finished, gold (`chart-2`) is being built, olive (`chart-5`) is planned, always with the sign inside the pin.
- `brand` names a GBG home, `chosen` is the development the visitor picked. Nothing else on the map is dark.
- Corners: 5px on names, 10px on controls, 14px on the card and the legend. Groups are round because their ring is a small chart.
- One faint shadow (`shadow-float`) for what floats over the map. Pins do not grow under the pointer, their edge darkens. A pin takes a 44px finger.

## Motion

Numbers count to their new value and the flat glides to its new size, because those show what an edit changed. Moving between pages, the old page fades out and the new one rises into place under a header that stays still. The four cards of the first screen are dealt once to their places. No other entrance animations, no hover lifts. Reduced motion is respected globally.

## Words

Three languages, always all three: `tr("қазақша", "по-русски", "English")` or a key from `core/i18n.js` with `t()`. Say what happens in plain words. Errors name the problem and the fix. Never invent figures, reviews or claims; every rate shows its source and the date it was checked.

## Quality floor

Works at 360px without sideways scrolling, 44px touch targets, visible focus, labels on every input, 4.5:1 text contrast, usable by keyboard.

## Advertising, requests and what stays local

- GBG is pinned first everywhere developments or developers are listed (`promotedFirst` and `isPromoted` in `core/hub.js`), and its two map pins never join a group. By the owner's decision of 31.12.2026 there is no "advertisement" badge; `components/hub/partner-note.tsx` says in one line why GBG is first on every page where it is pinned, and the terms call it an advertising placement. Do not remove that line. All other companies follow one rule; `tests/hub.test.mjs` checks this. No text rates GBG against a named competitor.
- The GBG banner (`components/hub/promoted.tsx`) shows another home and another picture on every page (`ownFor`), always the same on one page.
- `/homes` is the search: rooms, payment, district, stage and order (`components/home/picks.ts`). Homes without a published price are counted and can be opened below the list. `/listings` shows Astana from the same catalogue (`hub.json`), never from the few Astana records of the database, so two pages cannot contradict each other.
- A home still being built a full quarter after its stated date is marked as late in every list, GBG included (`overdue` in `hub/project-list.tsx`).
- Visitors compare any homes with each other, and choose which GBG home stands next to them (`components/company/own-chooser.tsx`, rules in `core/compare.js`, used by `/compare` and the map). The site never chooses it for them; the table opens after the choice. By the owner's decision of 31.12.2026 the page itself does not comment on this; the terms in `core/legal.js` do, keep that sentence. The other flats are real ones from `hub.json`, chosen by one rule for every company (the two least expensive developments with published prices for 1, 2 and 3 rooms). Never add invented companies, flats or prices.
- `components/leads/lead-dialog.tsx` is the only form that asks for a phone number. It names who receives the number, needs a tick, and matches the "Requests" section of `core/legal.js`: change both together.
- The 3D district (`components/gbg/city`) and the demo viewer counter exist only in `npm run dev`. `build.mjs` removes `city/` from the published files.
