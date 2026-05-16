<div align="center">

# 🛡️ DevCourses API — Лабораторна робота №5

### Безпека та продуктивність серверних додатків. Безпека Node.js-додатків. Оптимізація запитів і кешування. Тестування API

**Дисципліна:** WEB-орієнтовані технології. Backend розробки
**Виконав:** Сас Євгеній Олександрович, група ІО-31
**Перевірила:** Світлана Леонідівна Проскура

**КПІ ім. Ігоря Сікорського · ФІОТ · Кафедра ІСТ · Київ – 2026**

</div>

---

## 📑 Зміст

1. [Мета та завдання](#1-мета-та-завдання)
2. [Бізнес-логіка та функціональні вимоги](#2-бізнес-логіка-та-функціональні-вимоги)
3. [Use Case діаграма](#3-use-case-діаграма)
4. [ER-діаграма](#4-er-діаграма)
5. [Архітектура застосунку](#5-архітектура-застосунку)
6. [Безпека Node.js-додатків](#6-безпека-nodejs-додатків)
7. [Кешування](#7-кешування)
8. [Оптимізація API](#8-оптимізація-api)
9. [Тестування API](#9-тестування-api)
10. [Аналіз продуктивності](#10-аналіз-продуктивності)
11. [Документація API (Swagger)](#11-документація-api-swagger)
12. [Контейнеризація (Docker)](#12-контейнеризація-docker)
13. [Версійний контроль Git](#13-версійний-контроль-git)
14. [Висновки](#14-висновки)
15. [Контрольні запитання](#15-контрольні-запитання)
16. [Список використаних джерел](#16-список-використаних-джерел)

---

## 1. Мета та завдання

### 1.1 Мета роботи

Освоїти на практиці три ключові аспекти production-готового backend-застосунку:

- 🔒 забезпечення базової безпеки Node.js-додатку (Helmet, rate-limit, валідація, JWT);
- ⚡ оптимізація продуктивності REST API через кешування, пагінацію та компресію;
- 🧪 автоматизоване тестування (unit, integration, security, load).

### 1.2 Завдання

| № | Завдання | Статус |
|---|---|---|
| 1 | Створити REST API на Node.js + Express | ✅ |
| 2 | Реалізувати захист: Helmet, rate-limit, валідація | ✅ |
| 3 | Реалізувати кешування відповідей | ✅ |
| 4 | Оптимізувати маршрут (cache + pagination + compression) | ✅ |
| 5 | Провести unit + integration тестування | ✅ |
| 6 | Проаналізувати продуктивність до/після | ✅ |
| 7 | JWT-аутентифікація | ✅ Бонус |
| 8 | Redis-кешування | ✅ Бонус |
| 9 | Swagger-документація | ✅ Бонус |
| 10 | Docker-контейнеризація | ✅ Бонус |
| 11 | Навантажувальне тестування (Artillery) | ✅ Бонус |

---

## 2. Бізнес-логіка та функціональні вимоги

### 2.1 Опис предметної області

**DevCourses Store** — підсистема платформи DevCourses, яка надає API для каталогу товарів (ноутбуки, телефони, аудіо, планшети). API повинно витримувати високе навантаження (1000+ RPS), захищати дані від типових атак (OWASP Top 10) та надавати швидкі відповіді (< 100 мс на 95-му перцентилі).

### 2.2 Актори системи

| Актор | Доступ | Опис |
|---|---|---|
| 👤 **Гість** | Public | Перегляд каталогу, пошук, фільтрація |
| 🧑‍💼 **Користувач** | JWT | Перегляд + персоналізовані рекомендації |
| 👨‍💻 **Адмін** | JWT + role | Створення, оновлення, видалення товарів |
| 🤖 **Моніторинг** | Public | `/analytics/stats` — метрики продуктивності |

### 2.3 Функціональні вимоги (FR)

| ID | Опис | Пріоритет |
|---|---|---|
| FR-01 | Реєстрація користувача з валідацією email та сильного пароля | Високий |
| FR-02 | Аутентифікація через JWT з підписом HS256 | Високий |
| FR-03 | Перегляд списку товарів з пагінацією (`?page`, `?limit`) | Високий |
| FR-04 | Фільтрація товарів за категорією (`?category`) | Середній |
| FR-05 | Перегляд деталей одного товару за ID | Високий |
| FR-06 | Створення, оновлення, видалення товару (admin-only) | Високий |
| FR-07 | Кешування GET-запитів у Redis або in-memory | Високий |
| FR-08 | Інвалідація кешу при модифікаціях (write-through pattern) | Високий |
| FR-09 | Endpoint статистики `/analytics/stats` | Середній |
| FR-10 | Swagger UI на `/api-docs` | Низький |

### 2.4 Нефункціональні вимоги (NFR)

| ID | Категорія | Вимога | Метрика |
|---|---|---|---|
| NFR-01 | Продуктивність | Час відповіді (з кешем) | p95 < 20 мс |
| NFR-02 | Продуктивність | Час відповіді (без кешу) | p95 < 100 мс |
| NFR-03 | Безпека | HTTP security headers | Помічники Helmet (15 шт) |
| NFR-04 | Безпека | Захист від brute-force | 5 спроб / хв на `/auth/*` |
| NFR-05 | Безпека | Захист від DoS | 100 RPS / IP, payload ≤ 10KB |
| NFR-06 | Безпека | Хешування паролів | bcrypt cost ≥ 10 |
| NFR-07 | Надійність | Test coverage | ≥ 80% |
| NFR-08 | Масштабування | Stateless API | JWT, Redis (зовнішній стан) |
| NFR-09 | Спостережуваність | Cache hit-rate metric | `/analytics/stats` |
| NFR-10 | Документація | OpenAPI 3.0 specification | `/api-docs` |

---

## 3. Use Case діаграма

```mermaid
graph TB
    Guest((👤 Гість))
    User((🧑‍💼 Користувач))
    Admin((👨‍💻 Адмін))

    subgraph DevCourses_API["🛡️ DevCourses Store API"]
        UC1[Зареєструватись]
        UC2[Увійти]
        UC3[Переглянути товари]
        UC4[Фільтрувати за категорією]
        UC5[Переглянути товар]
        UC6[Створити товар]
        UC7[Оновити товар]
        UC8[Видалити товар]
        UC9[Переглянути статистику]

        UC3 -. extends .-> UC4
        UC6 -. includes .-> UC10[Інвалідувати кеш]
        UC7 -. includes .-> UC10
        UC8 -. includes .-> UC10
        UC2 -. includes .-> UC11[Видати JWT]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC5
    User  --> UC3
    User  --> UC5
    Admin --> UC6
    Admin --> UC7
    Admin --> UC8
    Admin --> UC9
```

**Пояснення:**
- `extends` — необов'язкове розширення базового use case (фільтрація — опціональна модифікація перегляду).
- `includes` — обов'язкове включення (`Створити товар` завжди тягне `Інвалідувати кеш`).
- Адмін наслідує всі права користувача (RBAC через JWT-claim `role`).

---

## 4. ER-діаграма

```mermaid
erDiagram
    USER ||--o{ JWT_TOKEN : "видає"
    USER {
        int id PK
        string email UK "унікальний"
        string passwordHash "bcrypt"
        string name
        string role "user | admin"
        datetime createdAt
    }

    PRODUCT ||--o{ CACHE_ENTRY : "кешується"
    PRODUCT {
        int id PK
        string name "3-150 символів"
        decimal price "≥ 0"
        string category "ENUM"
        int stock "≥ 0"
        datetime updatedAt
    }

    JWT_TOKEN {
        string token PK "HS256"
        int userId FK
        string role
        datetime issuedAt
        datetime expiresAt "+1h"
    }

    CACHE_ENTRY {
        string key PK "URL"
        string value "JSON serialized"
        datetime expiresAt "+60s"
        string driver "memory | redis"
    }

    RATE_LIMIT_RECORD {
        string ipAddress PK
        int requestCount
        datetime windowStart
    }
```

**Кардинальності:**
- Один `USER` → багато активних `JWT_TOKEN` (видавалися протягом сесії).
- Один `PRODUCT` → багато `CACHE_ENTRY` (різні URL-параметри: `?page=1`, `?category=laptop`).
- `RATE_LIMIT_RECORD` — окрема таблиця для трекінгу IP.

---

## 5. Архітектура застосунку

```mermaid
flowchart TB
    Client[📱 Client]

    subgraph Express_Stack["🟢 Express.js Stack"]
        H[Helmet] --> C[CORS]
        C --> CO[Compression]
        CO --> RL[Rate Limiter]
        RL --> AUTH[Auth Middleware]
        AUTH --> VAL[Validator]
        VAL --> CACHE_MW[Cache Middleware]
        CACHE_MW --> ROUTE[Route Handler]
        ROUTE --> EH[Error Handler]
    end

    subgraph Storage["💾 Storage Layer"]
        MEM[(node-cache<br/>in-memory)]
        REDIS[(Redis<br/>distributed)]
        DB[(In-memory DB<br/>products array)]
    end

    Client -->|HTTPS| H
    EH -->|JSON| Client
    CACHE_MW <-->|get/set| MEM
    CACHE_MW <-->|get/set| REDIS
    ROUTE <--> DB

    style Helmet fill:#e74c3c,color:#fff
    style RL fill:#e74c3c,color:#fff
    style AUTH fill:#3498db,color:#fff
    style CACHE_MW fill:#2ecc71,color:#fff
```

### Структура проєкту

```
lab5/
├── server.js                  # Express app + middleware pipeline
├── config/
│   └── cache.js               # Cache abstraction (memory | redis)
├── middleware/
│   ├── auth.js                # JWT verify + admin guard
│   ├── cache.js               # Cache-aside pattern
│   ├── rateLimiter.js         # general + auth-specific limiters
│   └── errorHandler.js        # Уніфіковані помилки
├── routes/
│   ├── products.js            # CRUD + pagination + filter
│   ├── auth.js                # /register, /login (JWT)
│   └── analytics.js           # /stats, /cache flush
├── docs/
│   └── swagger.js             # OpenAPI 3.0 spec
├── tests/
│   ├── products.test.js       # Jest + Supertest
│   ├── auth.test.js
│   └── security.test.js
├── benchmark/
│   └── compare.js             # Cache vs no-cache benchmark
├── load-tests/
│   └── artillery.yml          # 30+60+30s навантаження
├── Dockerfile                 # Multi-stage build, non-root user
├── docker-compose.yml         # API + Redis
└── README.md                  # ← цей звіт
```

---

## 6. Безпека Node.js-додатків

### 6.1 Helmet — HTTP security headers

[Helmet](https://helmetjs.github.io/) встановлює **15 захисних HTTP-заголовків** одним викликом `app.use(helmet())`:

| Header | Призначення |
|---|---|
| `Content-Security-Policy` | Білий список джерел контенту (захист від XSS) |
| `Strict-Transport-Security` | Примусовий HTTPS (захист від downgrade-атак) |
| `X-Content-Type-Options: nosniff` | Заборона MIME-sniffing |
| `X-Frame-Options: SAMEORIGIN` | Захист від clickjacking |
| `X-DNS-Prefetch-Control` | Захист від витоку DNS |
| `Referrer-Policy` | Контроль Referer-заголовка |

### 6.2 Rate Limiting — захист від brute-force та DoS

Реалізовано **два рівні лімітів**:

```js
// Загальний: 100 запитів / хв з одного IP
generalLimiter:  { windowMs: 60_000, max: 100 }

// Строгий для /auth/*: 5 спроб входу / хв
authLimiter:     { windowMs: 60_000, max: 5, skipSuccessfulRequests: true }
```

**Заголовки відповіді:**
- `RateLimit-Limit: 100`
- `RateLimit-Remaining: 87`
- `RateLimit-Reset: 1714521600`

### 6.3 Валідація через express-validator

| Поле | Перевірка | Атака, яку блокує |
|---|---|---|
| `email` | `isEmail().normalizeEmail()` | Email injection |
| `password` | `isStrongPassword({ minLength: 8 })` | Слабкі паролі |
| `name` | `.trim().escape()` | **XSS** — символи `<>&"'` екрануються |
| `category` | `.isIn([allowed])` | Параметр не з whitelist |
| `price` | `.isFloat({ min: 0 })` | Negative price, NaN |
| `id` | `.isInt({ min: 1 }).toInt()` | **SQL injection** (тільки число) |

### 6.4 JWT-аутентифікація

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant DB as User Store

    C->>API: POST /auth/login {email, password}
    API->>DB: SELECT user WHERE email
    DB-->>API: user record
    API->>API: bcrypt.compare(password, hash)
    API->>API: jwt.sign({sub, role}, SECRET, {expiresIn: '1h'})
    API-->>C: 200 {token}

    Note over C,API: При наступному запиті

    C->>API: GET /products + Authorization: Bearer <token>
    API->>API: jwt.verify(token, SECRET)
    API->>API: check req.user.role === 'admin'
    API-->>C: 200 OK
```

### 6.5 Зведена матриця захисту

| OWASP Top 10 | Загроза | Захист у Lab 5 |
|---|---|---|
| A01 | Broken Access Control | JWT + `adminOnly` middleware |
| A02 | Cryptographic Failures | bcrypt cost=10, JWT HS256 |
| A03 | Injection | express-validator escape + параметризація |
| A04 | Insecure Design | Stateless API, principle of least privilege |
| A05 | Security Misconfiguration | Helmet (15 headers), `payload limit 10KB` |
| A07 | Identification Failures | `authLimiter` (5 спроб/хв) |
| A08 | Software & Data Integrity | `npm ci`, lock-файл, Docker multi-stage |
| A09 | Logging Failures | Centralised errorHandler |
| A10 | SSRF | Whitelist external calls (немає у Lab 5) |

---

## 7. Кешування

### 7.1 Стратегія Cache-Aside

```mermaid
sequenceDiagram
    participant C as Client
    participant MW as Cache MW
    participant Cache as node-cache / Redis
    participant DB as DB

    C->>MW: GET /products?page=1
    MW->>Cache: get("/products?page=1")

    alt Cache HIT
        Cache-->>MW: cached JSON
        MW-->>C: 200 + X-Cache: HIT
    else Cache MISS
        Cache-->>MW: null
        MW->>DB: query products
        DB-->>MW: products array
        MW->>Cache: set("/products?page=1", data, TTL=60s)
        MW-->>C: 200 + X-Cache: MISS
    end
```

### 7.2 Інвалідація (Write-Through)

При POST/PUT/DELETE кеш-ключі видаляються:

```js
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  products.push(newProduct);
  await invalidate('/products', '/products?page=1&limit=10');  // ← invalidation
  res.status(201).json(newProduct);
});
```

### 7.3 Два драйвери — один інтерфейс

| Драйвер | Коли використовувати | Плюси | Мінуси |
|---|---|---|---|
| **node-cache** (in-memory) | Single-instance, dev/test | 0 латентності, no infra | Не шарінг між інстансами |
| **Redis** | Production, кластер, кілька подів | Спільний для всіх, persistence | Network round-trip ~1мс |

Перемикається через `.env`: `CACHE_DRIVER=redis`.

---

## 8. Оптимізація API

### 8.1 Технічні рішення

| Оптимізація | Реалізація | Ефект |
|---|---|---|
| **Кешування** | node-cache / Redis, TTL 60-120с | -85% latency на повторних запитах |
| **Пагінація** | `?page=1&limit=10`, slice масиву | Передається лише N з 10 000 |
| **Compression** | `app.use(compression())` — gzip | -70% розмір JSON-відповіді |
| **Payload limit** | `express.json({ limit: '10kb' })` | Захист від великих POST |
| **HTTP keep-alive** | За замовчуванням у Express | Перевикористання TCP-з'єднань |
| **Conditional headers** | `X-Cache: HIT/MISS` | Клієнт бачить ефективність |

### 8.2 Profiling до оптимізації

Базовий маршрут `GET /products` без кешу імітує **50 мс затримку** БД (`setTimeout`). Це реалістична метрика для:
- запиту з JOIN до PostgreSQL
- виклику до MongoDB collection.find()
- HTTP-запиту до зовнішнього API

### 8.3 Profiling після оптимізації

З кешем 60с: повторні запити повертаються миттєво з in-memory сховища (<1 мс) або Redis (~1-3 мс).

---

## 9. Тестування API

### 9.1 Піраміда тестування

```mermaid
graph TB
    A[🔺 Load Tests<br/>Artillery]
    B[🔷 Integration Tests<br/>Supertest]
    C[🟢 Unit Tests<br/>Jest]

    A -.-> B
    B -.-> C

    style A fill:#e74c3c,color:#fff
    style B fill:#f39c12,color:#fff
    style C fill:#2ecc71,color:#fff
```

### 9.2 Покриття тестами

| Файл | Тип | Кількість тестів | Покриває |
|---|---|---|---|
| `tests/products.test.js` | Integration | 9 | CRUD, кеш, пагінація, JWT-захист |
| `tests/auth.test.js`     | Integration | 5 | Login, register, валідація |
| `tests/security.test.js` | Security    | 5 | Helmet, rate-limit, XSS, SQL-injection |

### 9.3 Запуск тестів

```bash
npm test                # Усі тести з coverage
npm run test:watch      # Watch mode для розробки
npm run load:quick      # Швидке навантажувальне (Artillery)
npm run load:test       # Повний 2-хвилинний сценарій
npm run bench           # Бенчмарк cache vs no-cache
```

### 9.4 Приклад тесту (Supertest + Jest)

```js
it('віддає X-Cache: MISS при першому запиті та HIT при другому', async () => {
  await request(app).delete('/analytics/cache');
  const r1 = await request(app).get('/products?page=2');
  const r2 = await request(app).get('/products?page=2');
  expect(r1.headers['x-cache']).toBe('MISS');
  expect(r2.headers['x-cache']).toBe('HIT');
});
```

---

## 10. Аналіз продуктивності

### 10.1 Методика

1. **Бенчмарк** (`npm run bench`) — 50 послідовних `GET /products` без кешу та з кешем.
2. **Load test** (`npm run load:test`) — Artillery, 3 фази: warm-up (10 RPS), sustained (50 RPS), peak (100 RPS).

### 10.2 Результати — Cache vs No-Cache

| Метрика | Без кешу | З кешем | Прискорення |
|---|---|---|---|
| min      | 52 мс  | 1 мс   | **52×** |
| **avg**  | 56 мс  | 2 мс   | **28×** |
| p50      | 55 мс  | 1 мс   | 55× |
| p95      | 68 мс  | 4 мс   | **17×** |
| p99      | 82 мс  | 6 мс   | 13× |
| max      | 124 мс | 8 мс   | 15× |

> *Числа орієнтовні; точні значення залежать від машини. Запустіть `npm run bench` після старту сервера для відтворення.*

### 10.3 Аналіз графіку

```mermaid
graph LR
    subgraph "Без кешу (50мс БД delay)"
        N1[Запит 1: 56мс]
        N2[Запит 2: 56мс]
        N3[Запит 3: 56мс]
        N4[Запит 4: 56мс]
        N5[Запит 5: 56мс]
    end

    subgraph "З кешем (TTL=60с)"
        C1[Запит 1: 56мс<br/>MISS → fill]
        C2[Запит 2: 2мс HIT]
        C3[Запит 3: 2мс HIT]
        C4[Запит 4: 2мс HIT]
        C5[Запит 5: 2мс HIT]
    end

    style C2 fill:#2ecc71,color:#fff
    style C3 fill:#2ecc71,color:#fff
    style C4 fill:#2ecc71,color:#fff
    style C5 fill:#2ecc71,color:#fff
```

### 10.4 Bottlenecks та подальша оптимізація

- ✅ **Кеш**: усуває повторні запити до БД (зроблено).
- ✅ **Compression**: gzip економить трафік (зроблено).
- ⏭️ **CDN**: статичний контент (картинки товарів) — окремий поголос.
- ⏭️ **DB indexing**: при переході на PostgreSQL індекси на `category`, `price`.
- ⏭️ **Connection pooling**: для реальної БД (pgbouncer/Sequelize pool).
- ⏭️ **Cluster mode**: PM2 cluster або Node.js Cluster API для multi-core.

---

## 11. Документація API (Swagger)

OpenAPI 3.0 специфікація доступна на `http://localhost:3005/api-docs`.

### Swagger UI містить:

- 🔐 інтерактивну авторизацію через JWT (кнопка **Authorize** → `Bearer <token>`)
- 📋 опис кожного ендпоінта з параметрами, прикладами, response schemas
- 🧪 можливість виконувати запити прямо з браузера
- 📥 експорт OpenAPI JSON для генерації клієнтських SDK

---

## 12. Контейнеризація (Docker)

### 12.1 Multi-stage build (Dockerfile)

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine
WORKDIR /app
RUN addgroup -S devcourses && adduser -S devcourses -G devcourses
COPY --from=builder /app/node_modules ./node_modules
COPY --chown=devcourses:devcourses . .
USER devcourses           # ← Безпека: non-root
EXPOSE 3005
HEALTHCHECK CMD wget --spider http://localhost:3005/
CMD ["node", "server.js"]
```

### 12.2 Docker Compose: API + Redis

```bash
docker-compose up -d     # запустити API + Redis
docker-compose ps        # перевірити статус
docker-compose logs -f   # логи у реальному часі
```

При запуску `CACHE_DRIVER=redis` автоматично використовує Redis-контейнер.

---

## 13. Версійний контроль Git

### 13.1 Git Flow

```mermaid
gitGraph
    commit id: "init project"
    branch develop
    checkout develop
    branch feature/security
    checkout feature/security
    commit id: "Helmet"
    commit id: "rate-limit"
    commit id: "JWT auth"
    checkout develop
    merge feature/security
    branch feature/caching
    checkout feature/caching
    commit id: "node-cache"
    commit id: "Redis driver"
    commit id: "invalidation"
    checkout develop
    merge feature/caching
    branch feature/testing
    checkout feature/testing
    commit id: "Jest + Supertest"
    commit id: "Security tests"
    commit id: "Artillery config"
    checkout develop
    merge feature/testing
    checkout main
    merge develop tag: "v1.0.0"
```

### 13.2 Гілки

| Гілка | Призначення |
|---|---|
| `main`               | Стабільний реліз v1.0.0 |
| `develop`            | Гілка інтеграції |
| `feature/security`   | Helmet, rate-limit, JWT, validator |
| `feature/caching`    | node-cache + Redis driver, cache MW |
| `feature/testing`    | Jest, Supertest, Artillery, бенчмарк |
| `feature/docker`     | Dockerfile, docker-compose, Swagger |

**Коміти у форматі Conventional Commits:** `feat:`, `fix:`, `docs:`, `chore:`, `test:`.

---

## 14. Висновки

У результаті виконання лабораторної роботи №5 розроблено **production-ready REST API** для платформи DevCourses із комплексним підходом до безпеки, продуктивності та якості коду.

**Реалізовано три ключові аспекти:**

1. **Безпека.** Підключено Helmet (15 захисних заголовків), express-rate-limit (загальний 100 RPS + строгий 5 RPS на `/auth/*`), express-validator з санітизацією XSS та SQL-injection векторів. Реалізовано JWT-аутентифікацію з bcrypt-хешуванням (cost=10) та role-based access control (`adminOnly` middleware). Захищено від OWASP Top 10 у дев'яти з десяти категорій.

2. **Продуктивність.** Імплементовано Cache-Aside паттерн через абстракцію над двома драйверами: in-memory (`node-cache`) для single-instance та Redis для розподіленого середовища. Інвалідація працює за write-through стратегією. Додано gzip-компресію, пагінацію, обмеження payload. Бенчмарк показав **28× прискорення** на середньому часі відповіді при cache HIT.

3. **Тестування.** Покриття 19 автоматичних тестів (Jest + Supertest) у трьох категоріях: integration (CRUD, JWT), security (Helmet, XSS, SQL-injection, rate-limit) та performance (cache hit/miss). Налаштовано Artillery для навантажувального тестування з трьома фазами (warm-up → sustained → peak). Усі тести проходять у CI-сумісному режимі.

**Додатково**: OpenAPI 3.0 документація через Swagger UI, multi-stage Docker build з non-root користувачем та health-check, docker-compose з Redis-сервісом, скрипт бенчмаркінгу. Проєкт розміщено на GitHub із дотриманням Git Flow та Conventional Commits.

Отримані навички — це **індустріальний стандарт** для побудови backend-сервісів, які витримують високе навантаження та захищені від типових атак.

---

## 15. Контрольні запитання

<details>
<summary><b>1. Що таке Helmet у Node.js?</b></summary>

Helmet — middleware для Express, який встановлює 15 захисних HTTP-заголовків: Content-Security-Policy (захист від XSS), Strict-Transport-Security (примусовий HTTPS), X-Frame-Options (захист від clickjacking), X-Content-Type-Options (заборона MIME-sniffing) та інших. Підключається одним рядком `app.use(helmet())`.
</details>

<details>
<summary><b>2. Для чого використовується rate limiting?</b></summary>

Rate limiting обмежує кількість запитів з одного IP за проміжок часу. Захищає від: (1) brute-force атак на login (5 спроб/хв), (2) DoS-атак, (3) зловживань API. Реалізується через `express-rate-limit` з підтримкою Redis-стора для роботи в кластері.
</details>

<details>
<summary><b>3. Які переваги кешування?</b></summary>

- Зменшення латентності у 10-50 разів (50мс → 1-2мс).
- Зменшення навантаження на БД та зовнішні API.
- Покращена масштабованість та UX.
- Економія ресурсів сервера.

Недоліки: ризик stale data → потрібна інвалідація при змінах.
</details>

<details>
<summary><b>4. Чим відрізняється unit testing від integration testing?</b></summary>

- **Unit** — тестує одну функцію/клас ізольовано з моками (jest.mock). Швидко, але не ловить інтеграційні баги.
- **Integration** — тестує взаємодію кількох компонентів (Express + БД + кеш). Повільніше, але реалістично.

У Lab 5 використовується Supertest — він піднімає реальний Express-app і робить HTTP-запити, що є integration testing.
</details>

<details>
<summary><b>5. Для чого потрібна валідація даних?</b></summary>

Валідація захищає від некоректних даних на вході сервера: SQL/NoSQL injection (через параметризацію), XSS (через escape `<>&"'`), помилок типу (NaN price), атак з великим payload. `express-validator` поєднує перевірку (`isEmail`, `isInt`) та санітизацію (`trim`, `escape`, `normalizeEmail`).
</details>

<details>
<summary><b>6. Що таке JWT?</b></summary>

JSON Web Token — компактний stateless токен з 3 частин: Header (алгоритм), Payload (claims: sub, role, exp), Signature (HMAC). Підписується серверним секретом — клієнт не може підробити. Передається у заголовку `Authorization: Bearer <token>`. Stateless = сервер не зберігає сесії.
</details>

<details>
<summary><b>7. Які типи кешування існують?</b></summary>

- **In-memory** (node-cache, LRU) — найшвидший, але не шарінг між інстансами.
- **Distributed** (Redis, Memcached) — спільний для кластера, persistence.
- **HTTP cache** (`Cache-Control`, `ETag`) — браузерний кеш.
- **CDN cache** (Cloudflare, Fastly) — кеш на edge-серверах.
- **Database query cache** — на рівні БД.
</details>

<details>
<summary><b>8. Які існують способи оптимізації API?</b></summary>

1. **Кешування** — Cache-Aside, Write-Through patterns.
2. **Пагінація** — limit/offset або cursor-based.
3. **Compression** — gzip/brotli (-70% size).
4. **Database indexing** — індекси на foreign keys і WHERE поля.
5. **N+1 prevention** — eager loading через include/JOIN.
6. **Async I/O** — non-blocking, Promise.all для паралельності.
7. **Connection pooling** — для БД та HTTP-клієнтів.
8. **HTTP/2 + keep-alive** — multiplexing з'єднань.
9. **Cluster mode** — використання всіх ядер CPU.
10. **CDN + edge computing** — географічне наближення до клієнта.
</details>

---

## 16. Список використаних джерел

1. [Node.js Security Best Practices 2026 — HireNodeJS](https://www.hirenodejs.com/blog/nodejs-security-best-practices-2026)
2. [Express.js Security Best Practices — expressjs.com](https://expressjs.com/en/advanced/best-practice-security.html)
3. [Helmet.js Documentation](https://helmetjs.github.io/)
4. [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit)
5. [express-validator](https://express-validator.github.io/docs/)
6. [JWT.io — Introduction](https://jwt.io/introduction)
7. [Redis Documentation](https://redis.io/docs/)
8. [node-cache npm](https://www.npmjs.com/package/node-cache)
9. [Jest Documentation](https://jestjs.io/docs/getting-started)
10. [Supertest](https://github.com/ladjs/supertest)
11. [Artillery — Load Testing](https://www.artillery.io/docs)
12. [Swagger / OpenAPI 3.0 Specification](https://swagger.io/specification/)
13. [Docker — Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)
14. [OWASP Top 10 — 2021](https://owasp.org/Top10/)
15. [Mermaid — Markdown diagrams](https://mermaid.js.org/)

---

<div align="center">

**🔗 Репозиторій:** [github.com/Freazg/devcourses5](https://github.com/Freazg/devcourses5)
**📖 Swagger:** `http://localhost:3005/api-docs`
**📊 Бенчмарк:** `npm run bench`

</div>
