# Задачи frontend
> Проверено: 2026-11-30 @ cdf521b+dirty

Формат: `FE-NN` — название. Приоритет P1 (важно) … P3. «Зависит от» — задачи другой стороны/контракты.
Готовность — только после зелёного `npm run accept` И APPROVE ревьюера (см. `decisions.md` SH-D02, `CLAUDE.md`).

## В работе

## Бэклог
> Контекст решений по бэклогу — `.ai/memory/backlog/README.md`; подробности задачи — файл .ai/memory/backlog/FE-NN.md (читать, когда задачу берут в работу).
- **FE-179 (P1)** Эпик FE-177, A: React 19.3, RTL 16, jest-dom 6, user-event 14 (`setup()`, await), `Input` без `forwardRef`, подъём RTK/Playwright. Подробности: `.ai/memory/backlog/FE-179.md`
- **FE-180 (P1)** Эпик FE-177, A: ESLint 10 flat config, react-hooks 7 (правила компилятора), перенос архитектурных правил FE-D25. Подробности: `.ai/memory/backlog/FE-180.md`
- **FE-181 (P1)** Эпик FE-177, B: DRY сервисов и нормализации (type guards, маппинг ошибок, участники, пути API). Подробности: `.ai/memory/backlog/FE-181.md`
- **FE-182 (P1)** Эпик FE-177, B: «слот запроса» в `reducers/chats.js` — фабрика thunk и `addRequestSlot` вместо 5 копий. Подробности: `.ai/memory/backlog/FE-182.md`
- **FE-183 (P1)** Эпик FE-177, B: общие кастомные хуки (слушатели, dismiss, debounce, thunk на mount, ошибки thunk). Подробности: `.ai/memory/backlog/FE-183.md`
- **FE-184 (P1)** Эпик FE-177, C: примитивы `StatusMessage` и `InlineAlert` вместо 5 блоков состояний и 6 классов ошибок; стили ошибки `CreateGroup`. Подробности: `.ai/memory/backlog/FE-184.md`
- **FE-185 (P1)** Эпик FE-177, C: `Tabs`, `IconButton` loading/danger, триггер `UserMenu` на Button, токены фокуса. Подробности: `.ai/memory/backlog/FE-185.md`
