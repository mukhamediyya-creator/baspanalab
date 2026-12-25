# БаспанаLab (Baspana Lab)

Қарапайым адамға үй алуды есептеп беретін сайт: ипотека іріктеу, ипотека калькуляторы, жинақ, жалдау мен ипотека (ΔW таза капитал моделі), Астана ЖК картасы, қала бағалары.
Сайт, который считает покупку жилья для обычных людей: подбор ипотеки, калькулятор, накопления, аренда против ипотеки, карта ЖК Астаны, цены по городам.

## Structure

- `web/`: the site. React 19, Vite, Tailwind v4, shadcn/ui (`radix-luma`). Design rules are in `DESIGN.md`.
  - `src/core/`: calculations, rules and texts without any interface. The tests cover this folder.
  - `src/lib/`: language, stored inputs, saved plans, data loading, account.
  - `src/components/ui/`: shadcn components. `src/components/shared/`: our own building blocks.
- `worker/`: Cloudflare Worker with the API, visitor accounts and page metadata. Data is in D1 (`drizzle/` holds the migrations).
- `tests/`: `node --test`.

## Commands

```bash
npm install && npm --prefix web install
npm test            # calculations, rules, accounts, page metadata
npm run typecheck
npm run dev         # interface on :5173, expects the Worker on :8787 for /api
npm run build       # web/ into dist/client, Worker into dist/server
```

Deploy: see `DEPLOY.md` (needs your own Cloudflare account; set `ADMIN_TOKEN` as a secret, never commit it).

Mortgage rules live in `web/public/mortgage-rules.json` and deposit rates in `web/src/core/deposits.js`; both carry the date they were checked. Results are estimates, not a bank decision or financial advice.
