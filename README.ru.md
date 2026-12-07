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
[ Database Layer ] (MongoDB Atlas / Кластер 'al-devstack')
         ▲
         │ (Mongoose ODM / Aggregation Facets / p-queue AI-шлюз)
[ Backend API Server ] (NestJS 10 / TypeScript / Socket.io / OpenAPI)
         ▲
         │ (REST API + Изолированные WS-комнаты + HttpOnly JWT Cookies)
[ Frontend Web App ] (React 19 / Vite 8 / Tailwind v4 / PWA / Vercel)
```

---

### ✨ Ключевые инженерные возможности

* **Интерактивная ГИС-матрица прогресса**: Отображает прогресс по веткам программы freeCodeCamp v9 на 6 континентах + открываемый *Секретный Фулстек-Остров* с трофеями, клавиатурной навигацией (`aria-live`) и переключаемым режимом строгого расчёта по урокам (`strictLessonProgress`).
* **Мультипользовательский RBAC и FinOps-управление**:
  * **3 уровня ролей**: `ADMIN`, `USER` и `DEMO_USER` (`recruiter-tech-lead`).
  * **Атомарная FIFO-ротация слотов**: Стандартные аккаунты `USER` ограничены **10 активными слотами** через транзакционное вытеснение самого старого профиля в MongoDB (`AuthService`), что удерживает кластер Atlas в бесплатном тарифе `$0`.
  * **RAM-песочница с нулевой стоимостью (`DEMO_USER`)**: Все виджеты дашборда, симуляция синхронизации, просмотр FinOps-метрик в Admin Core и предзаготовленные сценарии AI-интервью отдаются напрямую из оперативной памяти (`DemoTelemetryService`), а `AuthGuard` блокирует любые мутации БД (`403 Forbidden`).
* **Изолированный двухконтурный AI-шлюз (`Ollama` + `OpenRouter Free`)**:
  * **Строгая песочница для ИИ**: AI-агенты работают исключительно как изолированные микросервисы/адаптеры без доступа к изменению исходного кода — они управляют только JSON-конфигом селекторов, обогащением метаданных в MongoDB и диалогом интервью.
  * **Защита железа и токенов**: Все вызовы LLM проходят через последовательную очередь `p-queue` (`concurrency: 1`) с параметрами `keep_alive: 0` и `num_ctx: 2048` локально (безопасная работа в пределах 3 ГБ VRAM) и `OpenRouter Free` в продакшене (нулевая нагрузка на 512 МБ RAM сервера Railway).
  * **AI Технический Интервьюер**: Двуязычный (`EN` / `RU`) адаптивный тренажёр собеседований по задачам пользователя за последние 31 день с эффектом стриминга вопросов, оценкой ответов (`1–10`) и двухконтурной защитой суточной квоты живых LLM-запросов (по IP + `localStorage`).
  * **AI Data Enricher**: Фоновый воркер, присваивающий выполненным задачам технические теги компетенций и оценку сложности (`1–10`).
  * **Самовосстанавливающийся парсер (`parser/selectors.json`)**: Автоматически обнаруживает изменения вёрстки freeCodeCamp, чинит CSS-селекторы через LLM, сохраняет их в JSON и повторяет сбор данных без участия человека.
* **WebSockets в реальном времени и PWA**: Изолированные по пользователям комнаты Socket.io (`user:<username>`, `admins`) с авторизацией по краткоживущим тикетам `/api/auth/ws-token`, поддержка офлайн-режима через `vite-plugin-pwa` и строгие заголовки безопасности (`CSP`, `COOP`, `X-Frame-Options`, `X-Content-Type-Options`).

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

* **Облачная инфраструктура с бюджетом $0**: Развёрнуто на Vercel (Frontend), Railway (Backend в рамках микро-тарифа `$1.00/мес`), MongoDB Atlas `M0` и GitHub Actions.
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

Каждый `push` и `pull request` в ветку `main` запускает 3 параллельных джоба в `.github/workflows/ci.yml` (**21/21 автотестов** + ESLint + проверка production-сборок):
* **Backend (`Vitest` — 14 тестов)**: `CryptoService` (генерация/истечение JWT, PBKDF2, `timingSafeEqual`), `AuthGuard` (RBAC и блокировка мутаций для `DEMO_USER`) и `AppService` (изоляция тенантов, расчёт ГИС-метрик, сброс прогресса).
* **Parser (`pytest` — 4 теста)**: Парсинг сертификатов и ленты задач, FinOps-лимиты пагинации и AI-самовосстановление селекторов.
* **Frontend (`Vitest + React Testing Library` — 3 теста)**: Рендеринг `AuthForm` и блокировка/разблокировка кнопок для `DEMO_USER` и `ADMIN` в `ResetProgressModal` и `AdminModal`.

---

### 🗺️ Дорожная карта проекта (Roadmap)

#### Планы дальнейшего развития

- [ ] **Единая матрица секторов (`GEO_MAPPING`) и строгий рефакторинг TypeScript**: Перевод `DemoTelemetryService` на единый справочник `GEO_MAPPING` без дублирования лимитов уроков и замена оставшихся аннотаций `any` на фронтенде и бэкенде на строгие интерфейсы и DTO.
- [ ] **Персистентный Redis-слой (Cache-Aside и Rate Limiter на Railway Free `$5/мес`)**: Вынос кэша ГИС-карты (`TTL: 7 дней` под еженедельный крон + инвалидация по вебхуку), бессрочного обучаемого слепка `DEMO_USER` и суточных квот AI-интервью (`TTL: 24 часа`) в Redis с мягкой деградацией (`Graceful Fallback`) в RAM.
- [ ] **Переключатель режима `INC / TOT` и 7-дневный спарклайн активности в Admin Panel**: Выбор режима парсера (`INCREMENTAL` / `TOTAL`) при ручном запуске синхронизации пользователя и компактные 7-дневные спарклайны активности в таблице реестра кластера.
- [ ] **Плавные UI/UX-переходы и визуальная полировка**: Мягкое затухание оверлея синхронизации (`fade-out`), плавное проявление ГИС-карты и устранение мигания спиннера таблицы при сбросе кэша.

<details>
<summary>✅ <strong>Выполненные этапы (Архив)</strong></summary>

<br>

- [x] **Облачная архитектура с бюджетом $0 и Docker-оркестрация**: Production-деплой на Vercel, Railway, MongoDB Atlas и GitHub Actions с двумя конфигурациями `docker-compose`.
- [x] **Full-Stack миграция на TypeScript и NestJS 10**: Строгая типизация на фронтенде и бэкенде (`NestJS 10`, `Mongoose`, `React 19`, `Vite 8`, `Tailwind v4`).
- [x] **Интерактивная документация OpenAPI**: Живая песочница Swagger по адресу `/api-docs`.
- [x] **Мультипользовательский RBAC и FIFO-контроль ёмкости**: HttpOnly JWT-куки, изоляция ролей `ADMIN` / `USER` / `DEMO_USER` и атомарная FIFO-ротация на 10 слотов.
- [x] **Панель администратора и персональный сброс секторов**: FinOps-метрики кластера в реальном времени, ручной запуск синхронизации в GitHub Actions, каскадное удаление пользователей и сброс прогресса с сохранением сертификатов и режимом `strictLessonProgress`.
- [x] **WebSockets в реальном времени и клиентское кэширование**: Изолированные комнаты Socket.io (`user:<username>`) в связке с инвалидацией кэша TanStack Query.
- [x] **Двухконтурные AI-агенты**: Шлюз Local Ollama + OpenRouter Free, обеспечивающий работу двуязычного AI технического интервьюера, AI Data Enricher и самовосстанавливающегося парсера Playwright.
- [x] **Автоматизированный CI и усиление безопасности**: 21/21 модульных и компонентных тестов в GitHub Actions, `vite-plugin-pwa`, полная доступность (`A11Y`) и строгие заголовки `CSP` / `COOP` / `XFO`.

</details>
