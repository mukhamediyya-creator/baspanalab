# БаспанаLab design system

React 19, Vite, Tailwind v4 and shadcn/ui (`radix-luma` style). Code lives in `web/`.

## What the product is

People in Kazakhstan come here with one worry: can I afford a home, and what will it really cost? Every page answers one question with one number, then shows how that number is made. The visitor is often on a phone, reads Kazakh or Russian, and is not a finance person.

## Idea

The home page opens with the house (`Hero`, `House`), dressed with snow and lights in December and January. Right below is the site's own object, the flat drawn to scale (`Flat3D`), which gains rooms and furniture as it grows: money turned into square metres. Everything around them stays quiet.

## Colour

Tokens are in `web/src/index.css`, light and dark. Never write raw colours in a page.

| Token | Use |
|---|---|
| `primary` | The main green. Actions, active state, first chart series |
| `brand` | Deep green surface, `BrandCard` only, once per page, for the main answer |
| `lime` | One highlight per page: the figure to remember |
| `secondary`, `muted` | Quiet fills |
| `success`, `warning`, `destructive` with `*-soft` | Status only, always with a word next to it |
| `stage` | Backdrop of the 3D flat |

## Type

Golos Text for everything, drawn for Cyrillic and covering Kazakh letters. Page title 3xl to 5xl semibold, section title 2xl, card title lg, body base, support text sm. Nothing under 12px. Money uses `tabular-nums`. Sentence case everywhere: no all-caps labels, no small label above a heading, no arrows typed into text, no middle dots joining phrases.

## Layout

`Page` sets the width. Calculators: inputs on the left, the answer on the right and sticky; on phones the answer follows the inputs. Vary card weight: one `BrandCard`, white `Card`s for work areas, plain page background for lists and prose. Do not put a card in a card, and do not build rows of identical icon cards.

## Components

Use `components/ui` first, then `components/shared`:

- `Page`, `PageHeader` (the only h1, sets the tab title), `SectionTitle`
- `NumberField` (money, percent, years; optional slider), `BankProgramSelect`, `BankProgramInfo`
- `BrandCard`, `AnimatedNumber`, `ShareBar`, `YearChart`, `CityAreas`, `Flat3D`
- `CompanyLogo`, `Company`, `PageActions` (share, print, save)

shadcn rules that matter here: `FieldGroup` and `Field` for forms, `ToggleGroup` for 2 to 5 options, `Select` for longer lists, `Alert` for messages, `Empty` for empty states, `Skeleton` for loading, `Badge` for status, full `Card` composition, `data-icon` on icons in buttons, `gap-*` instead of `space-*`, `size-*` for squares, `cn()` for conditions, a title in every dialog and sheet.

## Motion

Numbers count to their new value and the flat glides to its new size, because those show what an edit changed. The house on the home page floats slowly. Moving between pages, the old page fades out and the new one rises into place under a header that stays still. No other entrance animations, no hover lifts. Reduced motion is respected globally.

## Words

Three languages, always all three: `tr("қазақша", "по-русски", "English")` or a key from `core/i18n.js` with `t()`. Say what happens in plain words. Errors name the problem and the fix. Never invent figures, reviews or claims; every rate shows its source and the date it was checked.

## Quality floor

Works at 360px without sideways scrolling, 44px touch targets, visible focus, labels on every input, 4.5:1 text contrast in both themes, usable by keyboard.
