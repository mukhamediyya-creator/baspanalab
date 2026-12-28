# Публикация БаспанаLab на Cloudflare Workers

Нужно: аккаунт Cloudflare (бесплатного плана достаточно) и Node.js 20+.

```bash
npm install && npm --prefix web install
npx wrangler login                          # откроется браузер, войдите сами
npx wrangler d1 create baspana-lab          # скопируйте database_id в wrangler.toml
npm run migrate                             # создаёт таблицы в базе
npx wrangler secret put ADMIN_TOKEN         # придумайте ключ владельца, не короче 16 символов
npm run deploy                              # сайт появится на https://baspana-lab.<ваш-поддомен>.workers.dev
```

Свой домен: Cloudflare Dashboard → Workers → baspana-lab → Settings → Domains.

## Панель владельца
Откройте `/admin` и введите ключ `ADMIN_TOKEN`. Без этого секрета вход в панель закрыт для всех.

## Вход через Google
Кнопка появляется, только когда задан `GOOGLE_CLIENT_ID` в `wrangler.toml`.
1. https://console.cloud.google.com → создайте проект → Google Auth Platform → Branding: название приложения и почта поддержки; Audience: External, затем Publish app.
2. Clients → Create client → Web application.
3. Authorized JavaScript origins: `https://baspana-lab.baspana-lab.workers.dev`, `http://localhost`, `http://localhost:5173`.
4. Скопируйте Client ID (он не секретный) в `wrangler.toml`, выполните `npm run migrate` и `npm run deploy`.

## Обновление сайта
Измените файлы в `web/src/` и снова выполните `npm run deploy`.

## Проверка
`npm test` запускает тесты перед публикацией.
