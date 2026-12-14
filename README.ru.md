[![al-devstack dashboard](./frontend/src/assets/dashboard-banner.webp)](https://al-devstack.vercel.app)

# al-devstack: Full-Stack ГИС-телеметрия и AI-интервьюер для freeCodeCamp

[![CI Quality Gate](https://github.com/livanov-as/al-devstack/actions/workflows/ci.yml/badge.svg)](https://github.com/livanov-as/al-devstack/actions/workflows/ci.yml)
[![Desktop Lighthouse](https://img.shields.io/badge/Lighthouse_Desktop-99%2F100%2F100%2F100-10b981?logo=lighthouse&logoColor=white)](https://al-devstack.vercel.app)
[![Mobile Lighthouse](https://img.shields.io/badge/Lighthouse_Mobile-79%2F100%2F100%2F100-0ea5e9?logo=lighthouse&logoColor=white)](https://al-devstack.vercel.app)
[![Security Headers](https://img.shields.io/badge/Security-CSP_%7C_COOP_%7C_XFO-34d399)](https://al-devstack.vercel.app)

Production-ready full-stack ГИС-дашборд телеметрии, самовосстанавливающийся конвейер скрейпинга и двуязычный (`EN` / `RU`) AI технический интервьюер для визуализации и проверки прогресса обучения на freeCodeCamp v9 в реальном времени.

🌐 **Live Production:** [https://al-devstack.vercel.app](https://al-devstack.vercel.app) *(доступен вход в один клик через **Войти в Демо-режим (Песочница)** без регистрации)*

📋 *The English version of the documentation is available [here](./README.md).*

---

### 🏗️ Архитектура системы и потоки данных

```properties
[ freeCodeCamp Profile ] (Целевой профиль)
         │ (Headless Playwright + AI Self-Healing селекторы)
         ▼
[ Parser Engine ] (Python 3.11 / Async Core / GitHub Actions)
         │ (Bulk Ops / Upsert + Подписанный Webhook сброса кэша)
         ▼
[ Database & Cache Layer ] (MongoDB Atlas 'al-devstack' + Redis Cache-Aside / Railway)
         ▲
         │ (Mongoose ODM / $facet-агрегации / ioredis / p-queue AI-шлюз)
[ Backend API Server ] (NestJS 10 / TypeScript / Socket.io / OpenAPI / Railway)
         ▲
         │ (REST API + Изолированные WS-комнаты + HttpOnly JWT Cookies)
[ Frontend Web App ] (React 19 / Vite 8 / Tailwind v4 / PWA / Vercel)
```

#### Диаграмма последовательности: телеметрия в реальном времени и Redis Cache-Aside

```mermaid
sequenceDiagram
    autonumber
    actor User as Клиент (React 19 PWA)
    participant API as NestJS API (Railway)
    participant Redis as Redis Cache (Railway)
    participant DB as MongoDB Atlas
    participant GHA as Парсер (GitHub Actions)

    User->>API: POST /api/auth/login
    API-->>User: Set-Cookie: al_session (HttpOnly JWT)
    User->>API: GET /api/auth/ws-token и Socket.io Handshake
    API-->>User: Подключение в комнату user:<username>

    User->>API: GET /api/progress/geo-stats
    API->>Redis: GET geo:stats:<username>
    alt Cache HIT (TTL 7 дней)
        Redis-->>API: Кэшированный JSON ГИС-карты
        API-->>User: 200 OK (X-Cache: HIT)
    else Cache MISS
        API->>DB: $facet-агрегация по 6 секторам
        DB-->>API: Агрегированная статистика
        API->>Redis: SETEX geo:stats:<username> (7d)
        API-->>User: 200 OK (X-Cache: MISS)
    end

    Note over GHA,API: Еженедельный Cron или ручной запуск INC / TOT в админке
    GHA->>DB: Bulk Upsert прогресса v9 и сертификатов
    GHA->>API: POST /api/progress/cache-flush (Bearer Token)
    API->>Redis: DEL geo:stats:<username>
    API-->>User: WS Emit "telemetry_updated" -> инвалидация TanStack Query
```

---

### ✨ Ключевые инженерные возможности

* **Интерактивная ГИС-матрица прогресса**: Отображает прогресс по веткам программы freeCodeCamp v9 на 6 континентах + открываемый *Секретный Фулстек-Остров* на базе единого справочника (`GEO_MAPPING`), с трофеями, клавиатурной навигацией (`aria-live`) и переключаемым режимом строгого расчёта по урокам (`strictLessonProgress`).
* **Персистентный Redis Cache-Aside и мягкая деградация (`RedisCacheService`)**:
  * **Кэш ГИС-агрегаций (`TTL: 7 дней`)**: Устраняет повторные `$facet`-агрегации в MongoDB Atlas, синхронизирован с еженедельным кроном парсера и мгновенной инвалидацией по вебхуку или сбросе прогресса.
  * **Персистентный слепок песочницы (`demo:snapshot:*`, без TTL)**: Сохраняет обучаемый слепок администратора для `DEMO_USER` между перезапусками и сном serverless-контейнера без обращений к MongoDB Atlas.
  * **Распределённый Rate Limiter (`quota:ai:*`, `TTL: 24 часа`)**: Контролирует суточные квоты живых LLM-запросов AI-интервьюера по IP и пользователю с автоматическим переключением в RAM `Map` (`FALLBACK`) при недоступности Redis.
* **Мультипользовательский RBAC, Admin Core и FinOps-управление**:
  * **3 уровня ролей**: `ADMIN`, `USER` и `DEMO_USER` (`recruiter-tech-lead`).
  * **Атомарная FIFO-ротация слотов**: Стандартные аккаунты `USER` ограничены **10 активными слотами** через транзакционное вытеснение самого старого профиля в MongoDB (`AuthService`), удерживая кластер Atlas в бесплатном тарифе `$0`.
  * **Панель администратора**: Живые FinOps-метрики кластера и статус Redis (`CONNECTED / FALLBACK`), 7-дневные спарклайны активности пользователей, тумблер режима парсера `INC` / `TOT` для внеплановых запусков GitHub Actions и каскадное удаление профилей.
* **Изолированный двухконтурный AI-шлюз (`Ollama` + `OpenRouter Free`)**:
  * **Строгая песочница для ИИ**: AI-агенты работают исключительно как изолированные микросервисы/адаптеры без доступа к изменению исходного кода — они управляют только JSON-конфигом селекторов, обогащением метаданных в MongoDB и диалогом интервью.
  * **Защита железа и токенов**: Все вызовы LLM проходят через последовательную очередь `p-queue` (`concurrency: 1`) с параметрами `keep_alive: 0` и `num_ctx: 2048` локально (безопасная работа в пределах 3 ГБ VRAM) и `OpenRouter Free` в продакшене (нулевая нагрузка на RAM сервера Railway).
  * **AI Технический Интервьюер и AI Data Enricher**: Двуязычный (`EN` / `RU`) адаптивный тренажёр собеседований по задачам пользователя за последние 31 день с эффектом стриминга и оценкой ответов (`1–10`), плюс фоновый воркер тегирования компетенций и сложности задач.
  * **Самовосстанавливающийся парсер (`parser/selectors.json`)**: Автоматически обнаруживает изменения вёрстки freeCodeCamp, чинит CSS-селекторы через LLM, сохраняет их в JSON и повторяет сбор данных без участия человека.
* **WebSockets в реальном времени, PWA и бесплатная Observability**:
  * Изолированные по пользователям комнаты Socket.io (`user:<username>`, `admins`) с авторизацией по краткоживущим тикетам `/api/auth/ws-token`, офлайн-режим через `vite-plugin-pwa` и строгие заголовки безопасности (`CSP`, `COOP`, `X-Frame-Options`, `X-Content-Type-Options`).
  * **Сквозная наблюдаемость платформы ($0)**: Единая телеметрия на базе встроенных инструментов **Railway Observability и RailQL** (структурированные логи NestJS и WebSockets, метрики RAM/CPU, отслеживание `5xx`-ошибок и `p95` задержек HTTP), **Vercel Edge/Rewrite и Build Logs**, а также **GitHub Actions Workflow Logs**.

---

### 🚀 Быстрый старт (Локальная оркестрация инфраструктуры)

Проект поддерживает два сценария запуска через Docker Compose:

#### Вариант А: Быстрый запуск из Docker Hub (Production-готовые образы)
Мгновенный запуск всего стека без локальной компиляции исходного кода:
```bash
docker compose -f docker-compose.hub.yml up -d
```

#### Вариант Б: Локальная сборка из исходников (Development / Build Mode)
Сборка и запуск всех контейнеров напрямую из локальных файлов проекта:
```bash
docker compose up -d --build
```

* **Веб-интерфейс (Frontend):** `http://localhost:3000`
* **Backend API и Swagger-документация:** `http://localhost:5000/api` и `http://localhost:5000/api-docs`

#### 🔑 Вход под `ADMIN` в локальном Docker и поведение парсера
* Зарегистрируйтесь в интерфейсе под именем `livanov-as` (или под значением, заданным в `ADMIN_INITIAL_USERNAME`), чтобы автоматически получить роль **`ADMIN`**.
* Внутри Docker (`IS_DOCKER_ENV=true`) глубина пагинации парсера ограничена `MAX_PAGES_LIMIT = 30` страниц за цикл для предсказуемого времени локального выполнения.

#### 🤖 Настройка двухконтурного AI-шлюза (3 режима)
1. **Демо-режим без настройки LLM**: Нажмите **Войти в Демо-режим (Песочница)** на экране входа, чтобы протестировать предзаготовленные сценарии интервью в RAM с нулевым расходом токенов.
2. **Локальная Ollama (оптимизировано под 3 ГБ VRAM)**:
   * Скачайте компактную кодовую модель (`ollama pull qwen2.5-coder:1.5b`) и включите опцию **«Expose Ollama to the network»** в настройках Ollama, чтобы контейнеры могли обращаться к `host.docker.internal:11434/v1`.
   * Параметры по умолчанию в `docker-compose` (`AI_PROVIDER=ollama`, `keep_alive: 0`, `num_ctx: 2048`) работают из коробки.
3. **Облачный OpenRouter Free Tier**:
   * Укажите в `.env` переменные `AI_PROVIDER=cloud`, `AI_BASE_URL=https://openrouter.ai/api/v1`, `AI_API_KEY=<ваш_ключ>` и `AI_MODEL=google/gemma-4-31b-it:free`.

---

### 📊 FinOps, производительность и оптимизация контейнеров

* **Облачная инфраструктура с бюджетом $0**: Развёрнуто на Vercel (Frontend), Railway Free Tier (`$5.00/мес` бесплатных кредитов — реальный расход `~$0.35–$0.70/мес` суммарно за NestJS API и single-node Redis), MongoDB Atlas `M0` и GitHub Actions.
* **Нагрузочный бенчмарк API (`autocannon`, 50 одновременных подключений / 10 с на `/api/progress/geo-stats`)**:

| Состояние кэша | Путь выполнения на бэкенде | Медианная задержка (`p50`) | Пропускная способность | Запросы в MongoDB Atlas |
| :--- | :--- | :--- | :--- | :--- |
| **`X-Cache: MISS`** | Прямая `$facet`-агрегация по 6 секторам | **940 мс** | Базовый (1 запрос) | Полное сканирование индекса |
| **`X-Cache: HIT`** | Redis Cache-Aside (`ioredis` на Railway) | **328 мс** *(в ~2.9 раза быстрее)* | **132.2 Req/Sec** *(пик 153)* | **0 запросов** |

* **Аудиты Lighthouse**:
  * **Desktop**: `99–100` Performance / `100` Accessibility / `100` Best Practices / `100` SEO.
  * **Mobile (Moto G Power, Slow 4G)**: `79` Performance (`1.9 с` FCP/LCP, `80 мс` TBT, объём передачи `204 KiB`) / `100` Accessibility / `100` Best Practices / `100` SEO.
* **Многоэтапная оптимизация Docker-образов**:

| Контейнер сервиса | Базовый runtime-образ | Платформа / Реестр | Тип сборки | Исходный размер | Оптимизированный размер | Экономия ресурсов |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **frontend** | Nginx 1.25-alpine | Vercel (Static) / Docker Hub | Multi-stage | ~450 MB | **49 MB** | **-89.1%** |
| **backend** | Node.js 20-alpine | Railway / Docker Hub | Multi-stage | ~320 MB | **210 MB** | **-34.4%** |
| **parser** | Python 3.11-slim (Bookworm) | GitHub Actions / Docker Hub | Single-browser | ~2.9 GB | **1.54 GB** | **-46.9%** |

---

### 🧪 Автоматическое тестирование и CI Quality Gate

Каждый `push` и `pull request` в ветку `main` запускает 3 параллельных джоба в `.github/workflows/ci.yml` (**26/26 автотестов** + ESLint + проверка production-сборок):
* **Backend (`Vitest` — 19 тестов)**: `CryptoService` (генерация/истечение JWT, PBKDF2, `timingSafeEqual`), `AuthGuard` (RBAC и блокировка мутаций для `DEMO_USER`), `RedisCacheService` (TTL-истечение, инвалидация по префиксу, атомарные счётчики, мягкая деградация в RAM) и `AppService` (изоляция тенантов, расчёт ГИС-метрик, сброс прогресса).
* **Parser (`pytest` — 4 теста)**: Парсинг сертификатов и ленты задач, FinOps-лимиты пагинации и AI-самовосстановление селекторов.
* **Frontend (`Vitest + React Testing Library` — 3 теста)**: Рендеринг `AuthForm` и блокировка/разблокировка кнопок для `DEMO_USER` и `ADMIN` в `ResetProgressModal` и `AdminModal`.

---

### 🗺️ План развития (Roadmap)

* **OAuth 2.0 авторизация (`Google` и `GitHub`)**: вход в один клик через бесплатные OAuth-приложения (`$0` влияния на FinOps, с сохранением 10-слотовой FIFO-ротации), привязка `fccUsername` и автоматическая проверка обязательных публичных разделов в настройках приватности freeCodeCamp (**My profile**, **My timeline** и **My certifications** в статусе `Public`, при этом остальные личные данные остаются `Private`).
* **Голосовой режим в AI Tech Interviewer (`Web Speech API`)**: голосовой ввод ответов (`SpeechRecognition`) и озвучка вопросов (`window.speechSynthesis`) на стороне браузера без нагрузки на сервер и затрат на платные аудио-модели.
* **AI NestJS Log Inspector**: лёгкий фоновый анализатор медленных запросов к MongoDB Atlas / Railway и попаданий в Redis-кэш с автоматическими рекомендациями по индексам и TTL.

<details>
<summary>✅ <strong>Выполненные этапы (Архив)</strong></summary>

<br>

* **Облачная архитектура с бюджетом $0 и оптимизация Docker**: многоэтапная сборка образов (`-89%` frontend, `-34%` backend, `-47%` parser) с деплоем на Vercel, Railway, MongoDB Atlas `M0` и GitHub Actions.
* **Строгий Full-Stack TypeScript и единый источник истины**: миграция на NestJS 10, Mongoose, React 19, Vite 8 и Tailwind v4 с единым справочником секторов `GEO_MAPPING`, переиспользуемыми UI-примитивами и OpenAPI (`/api-docs`).
* **Персистентный Redis Cache-Aside и Rate Limiter**: слой кэширования на `ioredis` (`7 дней` TTL для ГИС-карты, персистентные слепки `DEMO_USER`, суточные квоты AI-интервью) с автоматическим `Graceful Fallback` в RAM и ускорением ответов API в ~2.9 раза.
* **Мультипользовательский RBAC, Admin Core и FinOps-управление**: HttpOnly JWT-куки, изоляция ролей `ADMIN` / `USER` / `DEMO_USER`, атомарная 10-слотовая FIFO-ротация, 7-дневные спарклайны активности, тумблер `INC` / `TOT` и сброс прогресса с сохранением сертификатов.
* **WebSockets в реальном времени и плавная UX-полировка**: изолированные по пользователям комнаты Socket.io (`user:<username>`) через `/api/auth/ws-token`, инвалидация кэша TanStack Query, закреплённая колонка на мобильных экранах и плавные CSS-переходы.
* **Двухконтурные AI-агенты (`Ollama` + `OpenRouter Free`)**: защищённый очередью `p-queue` шлюз для двуязычного AI технического интервьюера, фонового AI Data Enricher и самовосстанавливающегося парсера Playwright (`parser/selectors.json`).
* **Автоматизированный CI Quality Gate, PWA и усиление безопасности**: 26/26 модульных и компонентных тестов в GitHub Actions, офлайн-режим `vite-plugin-pwa`, `100/100` Lighthouse Accessibility/SEO и строгие заголовки `CSP` / `COOP` / `XFO`.

</details>
