# Решения: Инструменты и проверки

Формат записи и правила — `../decisions.md`. Записи до FE-D51 перенесены из исходного `decisions.md` без изменений.

## FE-D24 — ESLint в приёмке для `src`, `e2e`, `scripts`, `mock-bff` с overrides по типу тестов (2026-10-12)
- **Решение:** `npm run accept` запускает `npx eslint src e2e scripts mock-bff --max-warnings=0` сразу после статических проверок. В `eslintConfig` (`package.json`) — `overrides`: для `e2e/**` отключены правила `testing-library/*` и `jest/*` (это Playwright, не Testing Library/Jest), для `scripts/**/*.test.js` — `no-template-curly-in-string` (строки с `${…}` там — тестовые данные). Подавление правил комментариями `eslint-disable` в коде не используется.
- **Почему:** выбор пользователя по FE-49 (аудит харнеса, P2.1): статический слой проверки отсутствовал — 9 ошибок в unit-тестах `src` не ловились приёмкой. Пресет `react-app/jest` применяет правила Testing Library/Jest ко всем `*.spec.js`/`*.test.js`, что даёт 67 ложных срабатываний в Playwright-тестах и тестах чекера.
- **Альтернативы:** линтить только `src` (e2e и скрипты без статической проверки); отдельный конфиг для `e2e` с `eslint-plugin-playwright` (точнее правила, но новая зависимость); не выбраны.

## FE-D25 — Архитектурные правила проекта исполняются правилами ESLint (2026-10-13)
- **Решение:** механизируемые правила `.ai/rules/patterns.md` и `.ai/rules/code-style.md` проверяет ESLint через `overrides` в `eslintConfig` (`package.json`): `no-restricted-imports` — `src/app/services/` и `src/app/reducers/` не импортируют `modules/`, слайсы не импортируют `store`; `no-restricted-globals`/`no-restricted-properties` — `fetch` только в `src/app/services/` (тесты исключены); `no-restricted-syntax` — без `console.log` в `src/`. Каждое правило с сообщением «почему / как исправить». Поведение правил закреплено тестом `scripts/eslint-rules.test.js` (ESLint API, `lintText` по зонам). Механизированные пункты в `patterns.md`/`code-style.md` заменены ссылкой на проверку. Существующие `console.log` в `Chats.js` и `JoinForm.js` удалены в той же задаче (FE-50).
- **Почему:** выбор пользователя по FE-50 (аудит харнеса, P2.2): ESLint уже в приёмке (FE-D24), понимает импорты, а не текст, без новых зависимостей; правило в тексте проверял только ревьюер, что стоило раундов ревью.
- **Альтернативы:** скрипт arch-check.sh с grep-гвардами (второй механизм рядом с ESLint, поиск по тексту с ложными срабатываниями); временное исключение файлов с `console.log` до FE-26/FE-44 (исключение легко забыть снять); не выбраны.

## FE-D26 — Тесты `scripts/` (node:test) без правил Jest и Testing Library в ESLint (2026-10-13)
- **Решение:** дополняет FE-D24: для `scripts/**/*.test.js` в `overrides` выключены те же правила `jest/*` и `testing-library/*`, что и для `e2e/**`, плюс `no-template-curly-in-string`.
- **Почему:** выбор пользователя по замечанию ревью FE-49: это тесты `node:test`, а не Jest; правила пресета `react-app/jest` дали бы ложные срабатывания на будущих тестах чекеров.
- **Альтернативы:** оставить только `no-template-curly-in-string` и расширять по факту ложных срабатываний; не выбрано.

## FE-D27 — Объём второй части аудита харнеса (FE-52) (2026-10-13)
- **Решение:** в FE-52 входят все четыре части: архив «Сделано» из `tasks.md` в отдельный файл памяти (читается только за историей); hooks `SessionStart` (сводка: ветка, «В работе», фокус, последняя приёмка) и `Stop` (проверка памяти с возвратом агенту при ошибке) в `.claude/settings.json`; штамп приёмки с хэшем дерева, по которому ревьюер не перезапускает приёмку при совпадении; синхронизация `state.md` с кодом и единый маршрутизатор (таблица — только в `CLAUDE.md`).
- **Почему:** выбор пользователя (аудит `docs/ai-harness-audit.md`, P2.3, P2.4, P3.1, P3.3): меньше чтения на старте задачи, механическая гарантия обновления памяти, ревьюер не повторяет приёмку и не конфликтует с `qa-tester` за порты (случилось в FE-49).
- **Альтернативы:** выполнить часть пунктов или отложить; не выбрано.

## FE-D28 — Контрактные тесты mock-BFF выполняются в приёмке (FE-53) (2026-10-13)
- **Решение:** `e2e/mock-bff.contract.spec.js` получает адрес mock-BFF, который поднимает Playwright в `npm run accept`, и выполняется в приёмке; условный `test.skip` всего файла убирается. Если тесты окажутся красными из-за расхождения mock-BFF с `docs/client-integration.md`, каждое расхождение — вопрос пользователю.
- **Почему:** выбор пользователя по FE-53: файл фактически не выполнялся, что противоречит запрету `test.skip` в `.ai/rules/testing.md` и оставляет контракт mock-BFF без проверки.
- **Альтернативы:** удалить спек как устаревший (контракт auth заменён `docs/client-integration.md`); зафиксировать исключение в `testing.md`; не выбраны.

## FE-D44 — Версия Node: 24 (2026-10-15)
- **Решение (выбор пользователя):** `.nvmrc` — `24`, `package.json` `engines.node` — `24.x`.
- **Почему:** на ней установлено локально (v24.15.0) и проходит `npm run accept`.
- **Альтернативы (не выбраны):** 22 LTS (нужна отдельная проверка приёмки).

## FE-D59 — Сборка и unit-тесты: Vite + Vitest вместо CRA (2026-11-30)
- **Решение (выбор пользователя, эпик FE-177):** `react-scripts` заменяется на Vite (dev-сервер, сборка, прокси вместо src/setupProxy.js (удалён в FE-178), переменные `VITE_*` через `import.meta.env`) и Vitest (unit-тесты, Jest-совместимый API: `jest.*` → `vi.*`). Миграция — задача FE-178; ESLint отвязывается от CRA в FE-180.
- **Почему:** `react-scripts` 5.0.1 не развивается, держит ESLint 8 и мешает переходу на React 19, RTL 16 и user-event 14; Vitest использует тот же конвейер, что и Vite, и не требует отдельной трансформации `import.meta`.
- **Альтернативы (не выбраны):** Vite + Jest — отдельный babel/jest-конфиг и обходы для `import.meta`; остаться на CRA и поднять только React 19 через overrides peer-зависимостей — не даёт актуального стека.
- **Шим `global.jest` (FE-179):** `src/setupTests.js` задаёт `global.jest = { advanceTimersByTime }`: RTL 16 продвигает fake timers только через глобальный `jest`, без него `findBy*`/`waitFor` зависают под `vi.useFakeTimers()`. Не удалять в FE-180 и FE-192.

## FE-D60 — TypeScript: отдельной фазой в конце эпика FE-177 (2026-11-30)
- **Решение (выбор пользователя):** перевод на TypeScript — фаза E эпика FE-177 (FE-190…FE-192), после миграции стека и рефакторинга: `allowJs`, постепенно `services/` и `reducers/`, затем UI и модули. Строгость `tsconfig` и судьба e2e/scripts/mock-bff — вопрос пользователю при старте FE-190.
- **Почему:** типизация уже очищенного кода не переделывается дважды; смена языка не смешивается с миграцией сборки.
- **Альтернативы (не выбраны):** остаться на JavaScript.

## FE-D61 — React Compiler: пока только правила линтера (2026-11-30)
- **Решение (выбор пользователя):** в FE-180 подключаются правила `eslint-plugin-react-hooks` 7, связанные с компилятором; `babel-plugin-react-compiler` не включается. Включение компилятора — отдельная задача после рефакторинга эпика FE-177, по решению пользователя.
- **Почему:** линтер ловит нарушения правил React уже сейчас, а регрессии автомемоизации не смешиваются с рефакторингом.
- **Альтернативы (не выбраны):** включить компилятор в фазе миграции; не использовать ни компилятор, ни его правила.

## FE-D62 — ESLint 9.x, подъём до 10 отдельной задачей (2026-12-07)
- **Решение (выбор пользователя):** в FE-180 используется ESLint 9.x с flat config; ESLint 10 — после того, как `eslint-plugin-react` и `eslint-plugin-jsx-a11y` объявят его поддержку.
- **Почему:** по peerDependencies `eslint-plugin-react` 7.37.5 и `eslint-plugin-jsx-a11y` 6.10.2 поддерживают ESLint до 9; обход через npm `overrides` не гарантирован.
- **Итог FE-180:** конфиг — `eslint.config.js` (CommonJS); `eslintConfig` и `eslint-config-react-app` удалены. Перенесены архитектурные правила FE-D25, `no-restricted-globals` (confusing-browser-globals) для всего кода, core-правила react-app (`eqeqeq`, `no-eval`, `no-use-before-define` и др., блок `CORE_RULES`; на уровне error, т. к. приёмка с `--max-warnings=0`), `react/jsx-pascal-case`, `react/style-prop-object`, `jsx-a11y/anchor-is-valid`, `jsx-a11y/aria-role`; правила Testing Library и Vitest — только для unit-тестов `src/`. Правила FE-D24/FE-D26 для `e2e/` и `scripts/` исполняются тем, что эти плагины туда не подключены; `no-template-curly-in-string` выключен для `scripts/**/*.test.js`.
- **Не возвращено из react-app:** `import/*` (`first`, `no-amd`, `no-anonymous-default-export`, `no-webpack-loader-syntax`) — нужен `eslint-plugin-import`, новая зависимость; `@typescript-eslint/*` и `flowtype/*` — в проекте нет TypeScript и Flow-аннотаций; `require.ensure`/`System.import` — webpack-специфика, проект на Vite; `react/forbid-foreign-prop-types` — относится к PropTypes, их нет (`react/no-typos` возвращено: ловит опечатки в `getDerivedStateFromError`/`componentDidCatch` у `ErrorBoundary`); форматирующие `rest-spread-spacing`, `unicode-bom`, `no-whitespace-before-property` — устарели в ESLint 9 (при переходе на ESLint 10 `dot-location` и `new-parens` из `CORE_RULES` придётся убрать, они удалены в 10).
- **`jsx-a11y/no-autofocus` выключено (решение пользователя по ревью FE-180):** в react-app правила не было; в проекте автофокус — осознанный приём (форма `CreateGroup` раскрывается по действию пользователя), `eslint-disable` в коде не используется.
- **Закрепление `@vitest/eslint-plugin` на 1.6.27** (1.6.28+ требует `typescript` >=6, в проекте ~5.9) снимается вместе с подъёмом TypeScript (FE-D60).
- **Альтернативы (не выбраны):** ESLint 10 с заменой eslint-plugin-react на `@eslint-react`; ESLint 10 с npm `overrides` на peer.
