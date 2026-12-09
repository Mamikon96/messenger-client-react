# Решения проекта: роутер

Тексты решений лежат в `decisions/<тема>.md` (FE-D51). Здесь — таблицы «ID → название → статус → файл»: найти строку, открыть только указанный файл (внутри — заголовок `## ID`). Читать целиком не нужно.

Заменённые решения («ЗАМЕНЕНО») перенесены в `decisions-archive.md` (FE-D41): FE-D06, FE-D30, FE-D32, FE-D33, FE-D34.

`SH-Dxx` — общие решения (процесс, приёмка, память, продукт); `FE-Dxx` — решения по frontend (архитектура, технологии). Нумерации независимы.

## Как добавить решение
1. Дописать запись в конец файла темы `decisions/<тема>.md` (подходящего нет — новый файл). Шаблон:
```
## SH-DNN / FE-DNN — Название (ГГГГ-ММ-ДД)
- **Решение:**
- **Почему:**
- **Альтернативы:**
```
2. Добавить строку в таблицу своей темы ниже (новый файл — новая тема-раздел). Статус: `действует` или `частично заменено <ID>`.
3. `bash scripts/check-memory.sh` = 0 (строка роутера на каждый ID, верный файл, уникальные ID).

## Память проекта: раскладка и порядок
| ID | Название | Статус | Файл |
|---|---|---|---|
| SH-D01 | AI-память хранится в `.ai/memory/` в репозитории (2026-10-04) | действует | `decisions/memory-structure.md` |
| SH-D03 | Память разделена на frontend/backend + общий контракт (2026-10-04) | действует | `decisions/memory-structure.md` |
| SH-D11 | Память: плоская раскладка `.ai/memory/` без подпапки `frontend/`, один `decisions.md` (2026-10-05) | действует | `decisions/memory-structure.md` |
| FE-D50 | Удаление `auth-contract.md` (2026-10-18) | действует | `decisions/memory-structure.md` |
| FE-D51 | `decisions.md` — роутер, тексты решений по темам в `decisions/*.md` (2026-10-18) | действует | `decisions/memory-structure.md` |
| FE-D52 | Архив `done.md` — роутер, записи по одной в `done/<ID>.md` (2026-10-18) | действует | `decisions/memory-structure.md` |
| FE-D53 | Лимит «Бэклога» в `tasks.md` и очередь `queue.md` (2026-10-18) | действует | `decisions/memory-structure.md` |

## Процесс: правила для агентов
| ID | Название | Статус | Файл |
|---|---|---|---|
| SH-D05 | Решение фиксируется сразу после выбора пользователя; пишет solution-architect (2026-10-05) | действует | `decisions/process-rules.md` |
| SH-D06 | Жёсткое правило для всех агентов: сомнение или нехватка данных → вопрос пользователю (2026-10-05) | действует | `decisions/process-rules.md` |
| FE-D03 | Процесс: память после любых изменений и согласование технологий (2026-10-05) | действует | `decisions/process-rules.md` |

## Сессии и стартовый контекст
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D41 | Экономия токенов: структура памяти и дисциплина сессий (2026-10-15) | действует | `decisions/session-context.md` |
| FE-D49 | Стартовый контекст: функции claude.ai и листинг скиллов (2026-10-17) | действует | `decisions/session-context.md` |
| FE-D54 | Отключить плагины chrome-devtools-mcp и context7 в проекте (2026-10-18) | действует | `decisions/session-context.md` |
| FE-D55 | Модель основной сессии и пороги контекста (2026-10-20) | действует | `decisions/session-context.md` |
| FE-D57 | Исключение из правила 9: мелкие правки scripts/ и .ai/ (2026-10-20) | действует | `decisions/session-context.md` |

## Git: PR и ветки
| ID | Название | Статус | Файл |
|---|---|---|---|
| SH-D07 | PR создаётся автоматически после коммита задачи; ветка удаляется автоматически после слияния (2026-10-05) | действует | `decisions/git-workflow.md` |
| SH-D08 | Ветка `develop` опубликована в `origin`; PR задач идут в `develop` (2026-10-05) | действует | `decisions/git-workflow.md` |

## Продукт и бэкенд
| ID | Название | Статус | Файл |
|---|---|---|---|
| SH-D04 | Backend исключён из проекта, остаётся только frontend (2026-10-05) | действует | `decisions/product-backend.md` |
| SH-D09 | Продукт: реальный мессенджер для малой закрытой группы, бэкенд — отдельный проект (2026-10-05) | частично заменено FE-D38 | `decisions/product-backend.md` |
| SH-D10 | Основа бэкенда: Node.js + WebSocket + PostgreSQL (2026-10-05) | действует | `decisions/product-backend.md` |

## Приёмка и контракт задачи
| ID | Название | Статус | Файл |
|---|---|---|---|
| SH-D02 | Приёмка задач через `npm run accept` (2026-10-04) | действует | `decisions/acceptance.md` |
| FE-D20 | Контракт задачи до кода с механической проверкой (2026-10-12) | действует | `decisions/acceptance.md` |
| FE-D23 | Лимит раундов ревью/QA и журнал провалов (2026-10-12) | действует | `decisions/acceptance.md` |
| FE-D29 | QA-проход обязателен только при изменении кода или стилей приложения (2026-10-13) | действует | `decisions/acceptance.md` |
| FE-D35 | Каскад проверок от дешёвых к дорогим (2026-10-13) | действует | `decisions/acceptance.md` |
| FE-D56 | Объём QA: кейсы контракта, полный проход по триггерам (2026-10-20) | действует | `decisions/acceptance.md` |

## User-кейсы и проверка состояния
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D16 | User-кейсы как источник истины и проверка состояния системы (2026-10-09) | действует | `decisions/user-cases.md` |

## Агент qa-tester
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D17 | Агент-тестировщик `qa-tester` поверх Playwright e2e (2026-10-09) | действует | `decisions/qa-tester.md` |
| FE-D36 | Отчёты qa-tester: файл на задачу в `.qa/runs/` (2026-10-13) | действует | `decisions/qa-tester.md` |
| FE-D37 | Разрешения Playwright MCP и «Стенд: известное» для qa-tester (2026-10-13) | действует | `decisions/qa-tester.md` |
| FE-D43 | qa-tester: Playwright MCP для прохода, Chrome DevTools MCP для диагностики (2026-10-15) | частично заменено FE-D54 | `decisions/qa-tester.md` |
| FE-D47 | qa-tester: дешёвый режим прохода (2026-10-17) | действует | `decisions/qa-tester.md` |
| FE-D48 | QA: кейсы про отказы и тайминги не проходятся в браузере (2026-10-17) | действует | `decisions/qa-tester.md` |

## Агенты, паттерны и плагины
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D18 | Паттерны и best practices для `react-engineer` и `react-reviewer` (2026-10-09) | действует | `decisions/agents.md` |
| FE-D21 | Ревьюер `react-reviewer` работает на модели opus (2026-10-12) | действует | `decisions/agents.md` |
| FE-D22 | Агенты: исправленные глобальные версии и проектные копии в `.claude/agents/` (2026-10-12) | действует | `decisions/agents.md` |
| FE-D42 | Плагины и агенты, видимые в проекте (2026-10-15) | действует | `decisions/agents.md` |
| FE-D63 | Агенты дизайн-ревью `ux-researcher` и `ui-designer` (2026-12-07) | действует | `decisions/agents.md` |

## Инструменты и проверки
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D24 | ESLint в приёмке для `src`, `e2e`, `scripts`, `mock-bff` с overrides по типу тестов (2026-10-12) | действует | `decisions/tooling-checks.md` |
| FE-D25 | Архитектурные правила проекта исполняются правилами ESLint (2026-10-13) | действует | `decisions/tooling-checks.md` |
| FE-D26 | Тесты `scripts/` (node:test) без правил Jest и Testing Library в ESLint (2026-10-13) | действует | `decisions/tooling-checks.md` |
| FE-D27 | Объём второй части аудита харнеса (FE-52) (2026-10-13) | действует | `decisions/tooling-checks.md` |
| FE-D28 | Контрактные тесты mock-BFF выполняются в приёмке (FE-53) (2026-10-13) | действует | `decisions/tooling-checks.md` |
| FE-D44 | Версия Node: 24 (2026-10-15) | действует | `decisions/tooling-checks.md` |
| FE-D59 | Сборка и unit-тесты: Vite + Vitest вместо CRA (2026-11-30) | действует | `decisions/tooling-checks.md` |
| FE-D60 | TypeScript: отдельной фазой в конце эпика FE-177 (2026-11-30) | действует | `decisions/tooling-checks.md` |
| FE-D61 | React Compiler: пока только правила линтера (2026-11-30) | действует | `decisions/tooling-checks.md` |
| FE-D62 | ESLint 9.x, подъём до 10 отдельной задачей (2026-12-07) | действует | `decisions/tooling-checks.md` |

## Состояние, структура кода, роутинг
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D01 | Redux Toolkit для состояния (до 2026-10-04, зафиксировано из кода) | действует | `decisions/frontend-structure.md` |
| FE-D02 | Структура «модуль = папка с компонентом и CSS» (зафиксировано из кода) | действует | `decisions/frontend-structure.md` |
| FE-D19 | Правило экспортов: компонент по default, вспомогательное — именованно (2026-10-09) | действует | `decisions/frontend-structure.md` |
| FE-D31 | Маршрутизация: `react-router` 7.x (2026-10-13) | частично заменено FE-D65 | `decisions/frontend-structure.md` |
| FE-D58 | Error Boundary: собственный класс-компонент без библиотек (2026-10-22) | действует | `decisions/frontend-structure.md` |
| FE-D65 | Адрес открытого чата в URL на `react-router` (2026-12-07) | действует | `decisions/frontend-structure.md` |
| FE-D66 | Раскладку экрана мессенджера держит `App` (2026-12-07) | действует | `decisions/frontend-structure.md` |
| FE-D67 | Внедрение `react-router` 8.x и адрес чата как источник правды (2026-12-09) | действует | `decisions/frontend-structure.md` |

## UI: токены, темы, дизайн
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D07 | UI: дизайн-токены на CSS custom properties и свой CSS, без UI-библиотек (2026-10-08) | действует | `decisions/ui-design.md` |
| FE-D08 | UI: три режима темы — светлая, тёмная, «как в системе» (2026-10-08) | действует | `decisions/ui-design.md` |
| FE-D09 | UI: визуальное направление «спокойный минимализм» (2026-10-08) | частично заменено FE-D64 | `decisions/ui-design.md` |
| FE-D64 | UI: визуальное направление «Мягкие слои» (2026-12-07) | действует | `decisions/ui-design.md` |
| FE-D10 | UI: объём редизайна (2026-10-08) | действует | `decisions/ui-design.md` |

## Авторизация через OAuth и BFF (исторически, частично заменено)
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D04 | Авторизация: OAuth Google/GitHub через BFF с httpOnly-cookie сессией (2026-10-05) | частично заменено FE-D38 | `decisions/auth-oauth.md` |
| FE-D05 | Авторизация: dev-прокси, контракт auth API, CSRF и истечение сессии (2026-10-05) | действует | `decisions/auth-oauth.md` |
| FE-D11 | Экран входа: тексты и поведение (2026-10-09) | действует | `decisions/auth-oauth.md` |

## Вход и регистрация по логину и паролю
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D38 | Вход и регистрация по логину/паролю (2026-10-13) | действует | `decisions/auth-password.md` |
| FE-D39 | Уточнения к переходу на пароли после планирования FE-85 (2026-10-13) | действует | `decisions/auth-password.md` |

## Контракт API и WebSocket
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D12 | Источник истины по API — `docs/client-integration.md` от бэкенда `messenger-server` (2026-10-09) | действует | `decisions/api-contract.md` |
| FE-D14 | Dev WebSocket: прямое подключение к порту бэкенда через `REACT_APP_WS_URL` (2026-10-09) | действует | `decisions/api-contract.md` |
| FE-D15 | Поведение клиента по пакету 8а `docs/client-integration.md` (2026-10-09) | действует | `decisions/api-contract.md` |

## mock-BFF и e2e
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D13 | e2e: mock-BFF только для auth и навигаций, REST и WebSocket — через Playwright (2026-10-09) | действует | `decisions/mock-bff-e2e.md` |
| FE-D40 | Ошибки валидации тела запроса в mock-BFF там, где спека молчит (2026-10-14) | действует | `decisions/mock-bff-e2e.md` |

## Чаты: поиск, отправка сообщений
| ID | Название | Статус | Файл |
|---|---|---|---|
| FE-D45 | Поиск людей, direct-чат из поиска, пустые группы и приглашение (2026-10-17) | действует | `decisions/chat-features.md` |
| FE-D46 | Отправка сообщений: ретраи, статусы иконками, лимит длины, local-чаты (2026-10-17) | действует | `decisions/chat-features.md` |
