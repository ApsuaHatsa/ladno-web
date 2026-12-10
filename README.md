# ladno-web

Веб-клиент сервиса личного учета долгов "Ladno" (React + JavaScript).

## Требования

- Node.js 20+
- npm 10+

## Запуск

```bash
npm install
npm run dev
```

Приложение откроется по адресу `http://localhost:5173`.

## Сборка

```bash
npm run build
npm run preview
```

## Слой API и моки (`src/api/`)

По умолчанию приложение работает поверх мок-сервера (`VITE_USE_MOCKS=true`), который повторяет контракт REST API (`/api/v1`) и сохраняет демо-состояние в `localStorage` без записи реальных паролей.

### Переключение на реальный API

1. Скопируйте `.env.example` в `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Отключите моки и укажите адрес бэкенда в `.env.local`:
   ```env
   VITE_USE_MOCKS=false
   VITE_API_BASE_URL=http://localhost:8000/api/v1
   ```
   Для тестового сервера: `http://91.231.219.132/api/v1`.
3. Перезапустите `npm run dev` (или пересоберите `npm run build`).

### Сценарии моков

В мок-режиме можно проверить все состояния ответа:
- **Успех с данными:** вход под `alex@example.com` / `Password123` (долги `i_owe` и `owed_to_me`, частичный возврат, история, уведомления).
- **Пустой ответ:** вход под `empty@example.com` / `Password123` (пустые списки долгов и уведомлений) либо `setMockConfig({ scenario: 'empty' })`.
- **Задержка ответа:** настраивается через `VITE_MOCK_DELAY_MS` в `.env.local`, через `setMockConfig({ delayMs: 1200 })`, `setMockConfig({ scenario: 'delay' })` или email `slow@example.com`.
- **Ошибка:** `error@example.com` при входе (`500`), неверный пароль (`401`), дубликат email при регистрации (`409`), невалидные поля (`422`), `ratelimit@example.com` при сбросе пароля (`429`), или `setMockConfig({ scenario: 'error' })` (`503`).

Реальные пароли пользователей в `localStorage` не сохраняются.
