# БаспанаLab (Baspana Lab)

Қарапайым адамға үй алу жолын түсіндіретін сайт: үй алу жоспары, бюджет, ипотека іріктеу, калькуляторлар, Астана ЖК картасы, жалдау мен ипотека (ΔW таза капитал моделі).
Сайт для обычных людей: план покупки жилья, бюджет, подбор ипотеки, калькуляторы, карта ЖК Астаны, аренда против ипотеки.

- Frontend: vanilla JS (`public/`), backend: Cloudflare Worker (`worker/`) + D1.
- Run tests: `npm test`. Build: `npm run build`. Deploy: see `DEPLOY.md` (needs your own Cloudflare account; set `ADMIN_TOKEN` as a secret, never commit it).
- Mortgage rules: `public/mortgage-rules.json` (check the verification date). Results are estimates, not a bank decision or financial advice.
