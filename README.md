# Finance API

**Тема курсовой работы:** Разработка REST API для системы учёта личных финансов.

Finance API — учебное серверное приложение, в котором пользователь ведёт собственные доходы и расходы: записывает транзакции, раскладывает их по категориям, задаёт месячные лимиты и смотрит сводку. Приложение предоставляет REST API с JSON-ответами, хранит данные в PostgreSQL через Prisma ORM, выдаёт JWT при входе и разграничивает права между обычным пользователем и администратором. Дополнительно в проект включён простой веб-интерфейс, который работает поверх этого же API.

**Статус:** учебный проект.
**Дата обновления документации:** 03.12.2026.

## Содержание

1. [Технологии](#1-технологии)
2. [Возможности](#2-возможности)
3. [Структура проекта](#3-структура-проекта)
4. [Установка и запуск](#4-установка-и-запуск)
5. [Модель данных](#5-модель-данных)
6. [Роли и права доступа](#6-роли-и-права-доступа)
7. [HTTP API](#7-http-api)
8. [Коды ответов и ошибки](#8-коды-ответов-и-ошибки)
9. [Примеры проверки](#9-примеры-проверки)
10. [Веб-интерфейс](#10-веб-интерфейс)
11. [Безопасность и воспроизводимость](#11-безопасность-и-воспроизводимость)
12. [Итоги и авторство](#12-итоги-и-авторство)

## 1. Технологии

| Технология | Для чего используется |
|---|---|
| **Node.js** (ES Modules) | Среда выполнения JavaScript на сервере |
| **Express.js 4** | HTTP-сервер и маршрутизация |
| **PostgreSQL** | Реляционная база данных |
| **Prisma ORM 6** | Описание схемы, миграции, запросы к базе |
| **Argon2id** (`argon2`) | Хеширование паролей |
| **jsonwebtoken** | Выдача и проверка JWT |
| **Zod** | Валидация входных данных |
| **dotenv** | Загрузка переменных окружения из `.env` |
| HTML, CSS, JavaScript | Веб-интерфейс (без фреймворков и сборки) |

## 2. Возможности

- Регистрация с ролью `USER`: выдать себе роль `ADMIN` при регистрации нельзя.
- Вход по email и паролю, выдача JWT (срок жизни задаётся в `.env`).
- Проверка токена и роли на сервере (`requireAuth`, `requireRole`).
- Полный CRUD транзакций с фильтрами и постраничной выдачей. Каждая транзакция возвращается вместе со своей категорией.
- Личные категории пользователя и общие категории администратора, переименование и удаление с защитой от потери данных.
- Месячные бюджеты по категориям расходов с расчётом «потрачено / осталось / превышено».
- Сводка по доходам, расходам и балансу, расходы по категориям.
- Раздел администратора: список пользователей, смена ролей, удаление.
- Валидация данных, единый формат ошибок, корректные HTTP-статусы.

## 3. Структура проекта

```text
finance-api/
├── docs/
│   └── erd.png
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── public/
│   ├── css/style.css
│   ├── fonts/
│   ├── js/app.js
│   └── index.html
├── src/
│   ├── config/
│   │   ├── env.js
│   │   └── prisma.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── budgets.controller.js
│   │   ├── categories.controller.js
│   │   ├── stats.controller.js
│   │   ├── transactions.controller.js
│   │   └── users.controller.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validate.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── budgets.routes.js
│   │   ├── categories.routes.js
│   │   ├── stats.routes.js
│   │   ├── transactions.routes.js
│   │   ├── users.routes.js
│   │   └── index.js
│   ├── schemas/
│   │   └── index.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── budgets.service.js
│   │   ├── categories.service.js
│   │   ├── stats.service.js
│   │   ├── transactions.service.js
│   │   └── users.service.js
│   ├── utils/
│   │   └── httpError.js
│   ├── app.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

Поток обработки запроса: **HTTP → Route → Middleware (JWT, роль, валидация) → Controller → Service → Prisma Client → PostgreSQL**. Контроллеры только принимают запрос и отвечают, вся логика и работа с базой находятся в сервисах. Ошибки любого слоя попадают в единый `errorHandler`.

## 4. Установка и запуск

### 4.1. Что понадобится

- Node.js 20 или новее с npm.
- PostgreSQL 14 или новее (в разработке использовался PostgreSQL 17).
- Терминал: PowerShell или терминал VS Code.
- pgAdmin 4 или Prisma Studio — необязательно, для просмотра базы.

Если PowerShell не даёт запускать `npm` из-за политики скриптов, используйте `npm.cmd` и `npx.cmd` вместо `npm` и `npx`.

### 4.2. Получение проекта и установка зависимостей

Склонируйте репозиторий (ссылка в конце документа) или откройте папку проекта в VS Code и выполните в её корне:

```powershell
npm install
```

### 4.3. Создание базы данных

В PostgreSQL нужна пустая база `finance_db`. Через SQL Shell (psql):

```sql
CREATE DATABASE finance_db;
```

или через pgAdmin 4: `Servers → PostgreSQL → Databases → Create → Database`.

### 4.4. Настройка окружения

Скопируйте образец и откройте `.env` в редакторе:

```powershell
copy .env.example .env
```

Подставьте свой пароль PostgreSQL и случайный `JWT_SECRET`:

```dotenv
PORT=3000
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/finance_db?schema=public"
JWT_SECRET="REPLACE_WITH_A_LONG_RANDOM_STRING"
JWT_EXPIRES_IN="1h"
```

Если в пароле есть спецсимволы (`@`, `#`, `/`, `:`), их нужно закодировать в `DATABASE_URL` (например, `@` → `%40`). Сгенерировать секрет можно командой:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Файл `.env` нельзя публиковать на GitHub:** он указан в `.gitignore`, а в репозитории хранится только `.env.example` без настоящих секретов.

### 4.5. Миграции и тестовые данные

```powershell
npx prisma migrate deploy
npm run db:seed
```

`migrate deploy` применяет уже готовые миграции из `prisma/migrations` и создаёт в базе таблицы. Если вы меняете схему в `schema.prisma`, для разработки используйте `npx prisma migrate dev --name имя_миграции`. Скрипт `db:seed` добавляет тестовые данные: двух пользователей, четыре общие категории, несколько транзакций и один бюджет.

| Роль | Email | Пароль |
|---|---|---|
| `ADMIN` | `admin@example.com` | `Admin12345` |
| `USER` | `user@example.com` | `User12345` |

Это учебные данные для локальной базы. Полностью сбросить базу к исходному состоянию можно командой `npx prisma migrate reset` (все данные будут удалены, миграции и seed применятся заново).

### 4.6. Запуск сервера

```powershell
npm run dev
```

Режим `dev` перезапускает сервер при изменении файлов. Обычный запуск: `npm start`. Сервер доступен по адресу `http://localhost:3000`.

Быстрая проверка:

- `GET http://localhost:3000/health` — ответ `{"status":"ok"}`.
- `http://localhost:3000/` — веб-интерфейс.
- `GET http://localhost:3000/api/categories` без токена вернёт `401`: это нормально, маршрут защищён.

### 4.7. Просмотр базы

```powershell
npx prisma studio
```

Откроется страница `http://localhost:5555` с таблицами `User`, `Category`, `Transaction`, `Budget`.

## 5. Модель данных

Четыре сущности:

| Сущность | Основные поля | Связи |
|---|---|---|
| `User` | `id` PK, `email` UNIQUE, `name`, `role`, `passwordHash`, `createdAt` | Один пользователь — много категорий, транзакций и бюджетов |
| `Category` | `id` PK, `name`, `type`, `userId` FK (null — общая категория) | Одна категория — много транзакций и бюджетов |
| `Transaction` | `id` PK, `amount`, `type`, `description`, `date`, `categoryId` FK, `userId` FK | Принадлежит пользователю и категории |
| `Budget` | `id` PK, `limitAmount`, `month`, `categoryId` FK, `userId` FK | Принадлежит пользователю и категории |

Дополнительные правила:

- `role` принимает значения `USER` или `ADMIN`, `type` — `INCOME` или `EXPENSE`.
- Для `Budget` задано составное уникальное ограничение (`userId`, `categoryId`, `month`): на одну категорию в одном месяце бывает один лимит.
- Суммы хранятся как `Decimal(12, 2)`, чтобы избежать ошибок округления.
- Категории с привязанными транзакциями или бюджетами удалить нельзя, для этого внешние ключи защищены правилом `Restrict`.

![ER-диаграмма Finance API](docs/erdnew.png)

<details>
<summary>*Жёлтый ключ - первичный ключ (PK), серый ключ - внешний ключ (FK). Связь «один ко многим» показана «вороньей лапкой» на стороне «многие».</summary>

```mermaid
erDiagram
    USER ||--o{ CATEGORY : "создаёт"
    USER ||--o{ TRANSACTION : "владеет"
    USER ||--o{ BUDGET : "задаёт"
    CATEGORY ||--o{ TRANSACTION : "классифицирует"
    CATEGORY ||--o{ BUDGET : "ограничивает"

    USER {
        int id PK
        string email UK
        string name
        enum role "USER | ADMIN"
        string passwordHash
        datetime createdAt
    }
    CATEGORY {
        int id PK
        string name
        enum type "INCOME | EXPENSE"
        int userId FK "null = общая категория"
    }
    TRANSACTION {
        int id PK
        decimal amount
        enum type "INCOME | EXPENSE"
        string description
        datetime date
        int categoryId FK
        int userId FK
    }
    BUDGET {
        int id PK
        decimal limitAmount
        string month "YYYY-MM"
        int categoryId FK
        int userId FK
    }
```

</details>

## 6. Роли и права доступа

| Действие | Гость | `USER` | `ADMIN` |
|---|:---:|:---:|:---:|
| Регистрация и вход | Да | Да | Да |
| Профиль `/api/auth/me` | Нет | Да | Да |
| Свои транзакции: просмотр, создание, изменение, удаление | Нет | Да | Да |
| Чужая транзакция по ID | Нет | Нет (`404`) | Да |
| Просмотр транзакций другого пользователя (`?userId=`) | Нет | Нет | Да |
| Свои категории, бюджеты и статистика | Нет | Да | Да |
| Общие категории: создание, изменение, удаление | Нет | Нет (`403`) | Да |
| Пользователи: список, смена роли, удаление | Нет | Нет (`403`) | Да |

Принципы:

- Публичная регистрация всегда создаёт роль `USER`, даже если в запросе передано `"role": "ADMIN"`. Первого администратора создаёт seed-скрипт, дальше роль меняет другой администратор через `PATCH /api/users/:id/role` или локально через Prisma Studio.
- Владелец ресурса определяется по подтверждённому `req.user.id`, а не по полю `userId` в теле запроса: оно игнорируется.
- Роль берётся из базы при каждом запросе, поэтому смена роли или удаление пользователя действует сразу, даже если у него остался старый токен.
- Чужие личные ресурсы для обычного пользователя выглядят как несуществующие (`404`), так сервер не раскрывает, что запись существует.

## 7. HTTP API

Базовый адрес: **`http://localhost:3000`**.

Запросы с телом отправляются с заголовком `Content-Type: application/json`. Защищённые маршруты требуют заголовок `Authorization: Bearer <accessToken>`. У запросов `GET` и `DELETE` тела нет. Суммы (`amount`, `limitAmount` после создания) приходят в JSON строкой, например `"45000"`, потому что в Prisma поле имеет тип `Decimal`. `:id` — положительное целое число.

### Краткий перечень

| Метод | Endpoint | Доступ | Успех |
|---|---|---|---|
| GET | `/health` | Публичный | 200 |
| POST | `/api/auth/register` | Публичный | 201 |
| POST | `/api/auth/login` | Публичный | 200 |
| GET | `/api/auth/me` | JWT | 200 |
| GET | `/api/transactions` | JWT | 200 |
| GET | `/api/transactions/:id` | JWT, владелец или admin | 200 |
| POST | `/api/transactions` | JWT | 201 |
| PATCH | `/api/transactions/:id` | JWT, владелец или admin | 200 |
| DELETE | `/api/transactions/:id` | JWT, владелец или admin | 204 |
| GET | `/api/categories` | JWT | 200 |
| POST | `/api/categories` | JWT | 201 |
| POST | `/api/categories/shared` | JWT admin | 201 |
| PATCH | `/api/categories/:id` | JWT, владелец (общие — admin) | 200 |
| DELETE | `/api/categories/:id` | JWT, владелец (общие — admin) | 204 |
| GET | `/api/budgets` | JWT | 200 |
| POST | `/api/budgets` | JWT | 201 |
| GET | `/api/stats/summary` | JWT | 200 |
| GET | `/api/users` | JWT admin | 200 |
| PATCH | `/api/users/:id/role` | JWT admin | 200 |
| DELETE | `/api/users/:id` | JWT admin | 204 |

### 7.1. GET `/health` — состояние сервера

- **Доступ:** публичный. **Заголовки, параметры, тело:** отсутствуют.
- **200 OK:** `{"status":"ok"}`

### 7.2. POST `/api/auth/register` — регистрация

- **Доступ:** публичный. **Заголовок:** `Content-Type: application/json`.
- **Тело:** `email` — корректный адрес (приводится к нижнему регистру), `name` — строка от 1 до 100 символов, `password` — строка от 8 до 128 символов.

```json
{"email":"ivan@example.com","name":"Ivan","password":"StrongPass123"}
```

- **201 Created:**

```json
{"id":3,"email":"ivan@example.com","name":"Ivan","role":"USER","createdAt":"2026-12-03T10:00:00.000Z"}
```

- **Ошибки:** `400` — некорректные данные; `409` — email уже зарегистрирован; `500` — ошибка сервера. Поле `passwordHash` в ответ не попадает, переданное клиентом `role` игнорируется.

### 7.3. POST `/api/auth/login` — вход

- **Доступ:** публичный. **Заголовок:** `Content-Type: application/json`.
- **Тело:** `email`, `password`.

```json
{"email":"user@example.com","password":"User12345"}
```

- **200 OK:**

```json
{"accessToken":"<JWT>","user":{"id":2,"email":"user@example.com","name":"Test User","role":"USER","createdAt":"2026-12-03T09:00:00.000Z"}}
```

- **Ошибки:** `400` — некорректные поля; `401` — неверный email или пароль (сообщение одинаковое в обоих случаях); `500`. Токен в примере условный.

### 7.4. GET `/api/auth/me` — текущий пользователь

- **Доступ:** любой авторизованный пользователь. **Заголовок:** `Authorization: Bearer <accessToken>`.
- **200 OK:** объект пользователя (как в `user` из ответа входа).
- **Ошибки:** `401` — токен отсутствует, неверен или просрочен.

### 7.5. GET `/api/transactions` — список своих транзакций

- **Доступ:** JWT. **Заголовок:** `Authorization: Bearer <accessToken>`.
- **Query-параметры (все необязательные):** `type` (`INCOME` или `EXPENSE`), `categoryId`, `from` и `to` (даты), `page` (по умолчанию 1), `limit` (от 1 до 100, по умолчанию 20), `userId` (учитывается только для администратора).
- **200 OK:** страница транзакций с категориями и сведения о пагинации. Пример `GET /api/transactions?type=EXPENSE&limit=1`:

```json
{
  "data": [
    {
      "id": 2, "amount": "45000", "type": "EXPENSE", "description": "Groceries",
      "date": "2026-12-03T10:00:00.000Z", "categoryId": 2, "userId": 2,
      "category": {"id": 2, "name": "Food", "type": "EXPENSE"}
    }
  ],
  "meta": {"page": 1, "limit": 1, "total": 3}
}
```

- **Ошибки:** `400` — неверные параметры; `401` — нет токена. Если транзакций нет, возвращается `{"data":[],"meta":{...}}`.

### 7.6. GET `/api/transactions/:id` — транзакция по ID

- **Доступ:** владелец или admin. **Параметр:** `:id`. **Тело:** отсутствует.
- **200 OK:** один объект в формате элемента `data` выше (с категорией).
- **Ошибки:** `400` — неверный ID; `401`; `404` — записи нет или она чужая (для обычного пользователя).

### 7.7. POST `/api/transactions` — создание

- **Доступ:** JWT. **Заголовки:** `Content-Type: application/json`, `Authorization: Bearer <accessToken>`.
- **Тело:** `amount` — число больше нуля, `type` — `INCOME` или `EXPENSE`, `categoryId` — ID доступной категории (своей или общей), `description` — необязательная строка до 255 символов, `date` — необязательная дата (по умолчанию текущая). Тип транзакции должен совпадать с типом категории. Поле `userId`, если его передать, игнорируется.

```json
{"amount":15000,"type":"EXPENSE","description":"Taxi","date":"2026-12-02","categoryId":3}
```

- **201 Created:** созданная транзакция с объектом `category`.
- **Ошибки:** `400` — неверные данные или тип не совпадает с категорией; `401`; `404` — категория не найдена или недоступна.

### 7.8. PATCH `/api/transactions/:id` — изменение

- **Доступ:** владелец или admin. **Заголовки:** JSON и Bearer JWT.
- **Тело:** одно или несколько полей из `POST`, остальные остаются без изменений.

```json
{"amount":16000,"description":"Taxi to airport"}
```

- **200 OK:** обновлённая транзакция с `category`.
- **Ошибки:** `400` — неверный ID, пустое или некорректное тело; `401`; `404` — запись или категория не найдена.

### 7.9. DELETE `/api/transactions/:id` — удаление

- **Доступ:** владелец или admin. **Заголовок:** Bearer JWT. **Тело:** отсутствует.
- **204 No Content:** тело ответа пустое.
- **Ошибки:** `400` — неверный ID; `401`; `404`.

### 7.10. GET `/api/categories` — доступные категории

- **Доступ:** JWT. Возвращает свои категории пользователя и общие (`userId` равен `null`).
- **200 OK:**

```json
[{"id":1,"name":"Salary","type":"INCOME","userId":null},{"id":5,"name":"Gym","type":"EXPENSE","userId":2}]
```

- **Ошибки:** `401`.

### 7.11. POST `/api/categories` — своя категория

- **Доступ:** JWT. **Заголовки:** JSON и Bearer JWT.
- **Тело:** `name` — строка от 1 до 50 символов, `type` — `INCOME` или `EXPENSE`.

```json
{"name":"Gym","type":"EXPENSE"}
```

- **201 Created:** `{"id":5,"name":"Gym","type":"EXPENSE","userId":2}`
- **Ошибки:** `400`; `401`; `409` — категория с таким именем и типом уже есть среди доступных (регистр не учитывается).

### 7.12. POST `/api/categories/shared` — общая категория

- **Доступ:** только admin. Тело и ответ — как в 7.11, в ответе `userId` равен `null`.
- **Ошибки:** `400`; `401`; `403` — роль не `ADMIN`; `409`.

### 7.13. PATCH `/api/categories/:id` — переименование

- **Доступ:** владелец категории; общую категорию может менять только admin. **Тело:** `{"name":"Fitness"}`.
- **200 OK:** обновлённая категория.
- **Ошибки:** `400`; `401`; `403` — общая категория и роль `USER`; `404` — нет или чужая; `409` — такое имя уже занято.

### 7.14. DELETE `/api/categories/:id` — удаление

- **Доступ:** как у 7.13. **Тело:** отсутствует.
- **204 No Content.**
- **Ошибки:** `401`; `403`; `404`; `409` — категория используется транзакциями или бюджетами.

### 7.15. GET `/api/budgets` — бюджеты за месяц

- **Доступ:** JWT. **Query:** `month` в формате `YYYY-MM` (по умолчанию текущий месяц).
- **200 OK:** лимиты с расчётом расходов по каждой категории:

```json
[{"id":1,"month":"2026-12","limitAmount":60000,"categoryId":2,"userId":2,"category":{"id":2,"name":"Food"},"spent":45000,"remaining":15000,"exceeded":false}]
```

- **Ошибки:** `400` — неверный формат месяца; `401`.

### 7.16. POST `/api/budgets` — установка лимита

- **Доступ:** JWT. **Тело:** `categoryId`, `limitAmount` (число больше нуля), `month` (`YYYY-MM`). Бюджет можно задать только для категории расходов.

```json
{"categoryId":2,"limitAmount":60000,"month":"2026-12"}
```

- **201 Created:** созданный бюджет с категорией.
- **Ошибки:** `400` — неверные данные или категория не для расходов; `401`; `404` — категория недоступна; `409` — лимит на эту категорию и месяц уже существует.

### 7.17. GET `/api/stats/summary` — сводка

- **Доступ:** JWT. **Query (необязательные):** `from`, `to` — границы периода.
- **200 OK:**

```json
{"income":500000,"expense":65000,"balance":435000,"expensesByCategory":[{"categoryId":2,"category":"Food","total":45000}]}
```

- **Ошибки:** `400`; `401`.

### 7.18. GET `/api/users` — список пользователей

- **Доступ:** только admin.
- **200 OK:**

```json
[{"id":1,"email":"admin@example.com","name":"Admin","role":"ADMIN","createdAt":"2026-12-03T09:00:00.000Z","_count":{"transactions":0}}]
```

- **Ошибки:** `401`; `403` — роль не `ADMIN`.

### 7.19. PATCH `/api/users/:id/role` — смена роли

- **Доступ:** только admin. **Тело:** `{"role":"ADMIN"}` (допустимы `USER` и `ADMIN`).
- **200 OK:** пользователь с новой ролью (без `passwordHash`).
- **Ошибки:** `400` — неверная роль или попытка изменить собственную роль; `401`; `403`; `404` — пользователя нет.

### 7.20. DELETE `/api/users/:id` — удаление пользователя

- **Доступ:** только admin. Вместе с пользователем удаляются его транзакции, бюджеты и категории. **Тело:** отсутствует.
- **204 No Content.**
- **Ошибки:** `400` — нельзя удалить самого себя; `401`; `403`; `404`.

## 8. Коды ответов и ошибки

| Статус | Значение | Пример |
|---|---|---|
| `200 OK` | Успешный GET или PATCH | Получен список транзакций |
| `201 Created` | Ресурс создан | Регистрация, транзакция |
| `204 No Content` | Успешное удаление | Удалена транзакция |
| `400 Bad Request` | Неверные данные или ID | `{"error":"Validation failed","details":[{"field":"amount","message":"Number must be greater than 0"}]}` |
| `401 Unauthorized` | Нет или неверный токен | `{"error":"Authorization required"}` |
| `403 Forbidden` | Недостаточно прав | `{"error":"Forbidden: insufficient permissions"}` |
| `404 Not Found` | Ресурс или маршрут не найден | `{"error":"Transaction not found"}` |
| `409 Conflict` | Дубликат или ресурс используется | `{"error":"Email is already registered"}` |
| `500 Internal Server Error` | Непредвиденная ошибка | `{"error":"Internal server error"}` |

Все ошибки возвращаются в одном формате `{"error":"сообщение"}`, а при ошибках валидации добавляется массив `details` с полем и описанием проблемы. Централизованный `errorHandler` также превращает ошибки Prisma (нарушение уникальности, запись не найдена) в статусы `409` и `404`. Подробности внутренних сбоев пишутся только в лог сервера и клиенту не отдаются.

## 9. Примеры проверки

Ниже примеры для PowerShell. Токены в README и на скриншотах публиковать не нужно. Учебные аккаунты берутся из seed (раздел 4.5).

**Вход пользователя и получение токена:**

```powershell
$body = @{email="user@example.com";password="User12345"} | ConvertTo-Json
$login = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -ContentType "application/json" -Body $body
$headers = @{Authorization="Bearer $($login.accessToken)"}
```

**Профиль и список транзакций:**

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/me" -Headers $headers
Invoke-RestMethod -Uri "http://localhost:3000/api/transactions" -Headers $headers
```

**Запрос без токена (ожидается `401`):**

```powershell
curl.exe -i http://localhost:3000/api/transactions
```

**Обычный пользователь на административном маршруте (ожидается `403`):**

```powershell
curl.exe -i http://localhost:3000/api/users -H "Authorization: Bearer $($login.accessToken)"
```

**Администратор на том же маршруте (ожидается `200`):**

```powershell
$body = @{email="admin@example.com";password="Admin12345"} | ConvertTo-Json
$admin = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -ContentType "application/json" -Body $body
$adminHeaders = @{Authorization="Bearer $($admin.accessToken)"}
Invoke-RestMethod -Uri "http://localhost:3000/api/users" -Headers $adminHeaders
```

**Полный CRUD транзакции:**

```powershell
# Создание (id категории расходов смотрите в GET /api/categories)
$body = @{amount=15000;type="EXPENSE";description="Taxi";categoryId=3} | ConvertTo-Json
$tx = Invoke-RestMethod -Uri "http://localhost:3000/api/transactions" -Method POST -Headers $headers -ContentType "application/json" -Body $body

# Чтение
Invoke-RestMethod -Uri "http://localhost:3000/api/transactions/$($tx.id)" -Headers $headers

# Изменение
$patch = @{amount=16000} | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/api/transactions/$($tx.id)" -Method PATCH -Headers $headers -ContentType "application/json" -Body $patch

# Удаление (ответ 204, тела нет)
Invoke-RestMethod -Uri "http://localhost:3000/api/transactions/$($tx.id)" -Method DELETE -Headers $headers
```

**Проверка ошибок валидации и конфликтов:**

```powershell
# 400: отрицательная сумма
curl.exe -i -X POST http://localhost:3000/api/transactions -H "Content-Type: application/json" -H "Authorization: Bearer $($login.accessToken)" -d "{\"amount\":-5,\"type\":\"EXPENSE\",\"categoryId\":3}"

# 404: несуществующая транзакция
curl.exe -i http://localhost:3000/api/transactions/9999 -H "Authorization: Bearer $($login.accessToken)"

# 409: повторная регистрация существующего email
curl.exe -i -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"user@example.com\",\"name\":\"Test\",\"password\":\"User12345\"}"
```

**Регистрация не даёт роль администратора:**

```powershell
$body = @{email="new@example.com";name="New";password="StrongPass123";role="ADMIN"} | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/register" -Method POST -ContentType "application/json" -Body $body
```

В ответе будет `"role": "USER"`. Эти же проверки удобно выполнять в Postman или Thunder Client: в нём токен вставляется на вкладке `Auth → Bearer`.

## 10. Веб-интерфейс

Сервер отдаёт папку `public/` как статический сайт, поэтому после `npm run dev` интерфейс доступен на `http://localhost:3000/`. Он написан на чистых HTML, CSS и JavaScript и обращается к тому же API, что и Postman:

- вход и регистрация;
- главная: доходы, расходы, баланс, диаграмма расходов по категориям;
- транзакции: фильтры, постраничный просмотр, добавление, изменение и удаление;
- категории: добавление своих (в том числе прямо из формы транзакции), переименование, удаление;
- раздел «Администрирование» (виден только роли `ADMIN`): список пользователей, смена роли, удаление, просмотр транзакций выбранного пользователя. Свою роль и свою учётную запись администратор изменить или удалить не может.

Скрытие раздела администратора в меню лишь удобство: доступ к данным ограничивает сервер (`403` для роли `USER`). Токен хранится в браузере, а пользовательский текст выводится безопасным способом (`textContent`), чтобы исключить внедрение скриптов. Шрифты Manrope и Caveat лежат в `public/fonts/` (лицензия SIL OFL). Интерфейс дополняет API и не заменяет его: все маршруты проверяются отдельно через HTTP-клиент. Запускайте сайт через сервер на порту 3000, а не через расширения вроде Live Server, иначе запросы к `/api` не дойдут до сервера.

## 11. Безопасность и воспроизводимость

- В базе хранятся только хеши паролей Argon2id, исходные пароли не сохраняются.
- Роль `ADMIN` нельзя получить через публичную регистрацию.
- Защищённые маршруты проверяют JWT, а `requireRole('ADMIN')` проверяет роль на сервере.
- Владелец ресурса определяется из `req.user`, а не из `userId` клиента.
- Ответы не содержат `passwordHash`, ключ JWT и строку подключения к базе.
- Входные данные проверяются Zod, лишние поля отбрасываются.
- Секреты хранятся в `.env`, который исключён через `.gitignore` вместе с `node_modules/`.
- Миграции Prisma (`prisma/migrations`) входят в репозиторий: по ним база воспроизводится на любом компьютере.
- Перед сдачей проект проверяется на чистой базе по этому README: создать базу, `.env`, `npm install`, `npx prisma migrate deploy`, `npm run db:seed`, `npm run dev`.

## 12. Итоги и авторство

**Результаты проверки:** выполнены запросы регистрации и входа, получения профиля, полного CRUD транзакций, работы с категориями и бюджетами, а также проверки прав: запрос без токена (`401`), обращение пользователя к административному маршруту (`403`), успешные операции администратора. Примеры относятся к локальной учебной базе, а не к опубликованному серверу.

**Автор:** [Балманов К.А]  
**Учебная группа:** [16РПО]  
**Дата:** 03.12.2026  
**Репозиторий GitHub:** [[ссылка на репозиторий]](https://github.com/caroline-stacy/finance-api)
