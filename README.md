# ladno-web

Веб-клиент сервиса личного учета долгов "Ladno" (React + JavaScript).

## Репозитории и команда

- [Веб-клиент](https://github.com/ApsuaHatsa/ladno-web) на React и [REST API](https://github.com/surraulistic/debt-service) на FastAPI с PostgreSQL.
- [Контракт API с примерами](https://github.com/surraulistic/debt-service/blob/main/docs/api-contract.md) и [OpenAPI](https://github.com/surraulistic/debt-service/blob/main/docs/openapi.yaml).
- [ApsuaHatsa](https://github.com/ApsuaHatsa) разработал веб-клиент, схему данных, миграции, операции с долгами и возвратами, поиск, сводки и планировщик напоминаний.
- [surraulistic](https://github.com/surraulistic) подготовил каркас API, авторизацию, профиль, настройки, ленту уведомлений и развёртывание сервиса.
- [AlexanderHarebava](https://github.com/AlexanderHarebava) разработал Android-клиент на Kotlin.

## Требования

- Node.js 20+
- npm 10+

## Запуск

```bash
npm ci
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
   Для сборки на одном домене с API укажите `VITE_API_BASE_URL=/api/v1`.
3. Перезапустите `npm run dev` (или пересоберите `npm run build`).

Для локальной проверки сначала [запустите API и PostgreSQL](https://github.com/surraulistic/debt-service#локальный-запуск) и задайте `JWT_SECRET` перед стартом Uvicorn. Откройте [Swagger UI](http://127.0.0.1:8000/docs) и проверьте ответ `GET /health`. В браузере используйте `http://localhost:5173`, этот адрес разрешён в настройках CORS по умолчанию. Создайте отдельный аккаунт для проверки с реальным API.

### Проверка в мобильном браузере

1. Откройте «Мне должны» и добавьте долг на 1 250,75 ₽ без срока.
2. Установите срок на сегодня. Проверьте поиск по имени и откройте карточку.
3. Запишите возврат 250,25 ₽. В списке и карточке должно остаться 1 000,50 ₽.
4. Верните остаток в режиме «Весь долг». После обновления страницы проверьте архив и историю двух возвратов.
5. Переключите тему в настройках и выйдите из аккаунта.

Для запуска тестов выполните `npm test`. Проверка сборки выполняется командой `npm run build`.

### Сценарии моков

В мок-режиме можно проверить все состояния ответа:
- **Успех с данными:** вход под `alex@example.com` / `Password123` (долги `i_owe` и `owed_to_me`, частичный возврат, история, уведомления).
- **Пустой ответ:** вход под `empty@example.com` / `Password123` (пустые списки долгов и уведомлений) либо `setMockConfig({ scenario: 'empty' })`.
- **Задержка ответа:** настраивается через `VITE_MOCK_DELAY_MS` в `.env.local`, через `setMockConfig({ delayMs: 1200 })`, `setMockConfig({ scenario: 'delay' })` или email `slow@example.com`.
- **Ошибка:** `error@example.com` при входе (`500`), неверный пароль (`401`), дубликат email при регистрации (`409`), невалидные поля (`422`), `ratelimit@example.com` при сбросе пароля (`429`), или `setMockConfig({ scenario: 'error' })` (`503`).

Реальные пароли пользователей в `localStorage` не сохраняются.
