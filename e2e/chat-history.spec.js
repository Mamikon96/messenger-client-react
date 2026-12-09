const { test, expect } = require('@playwright/test');
const { login, sessionUserId } = require('./helpers/auth');

const message = (chatId, seq, senderId, body) => ({
  chatId,
  seq,
  senderId,
  clientId: `c-${chatId}-${seq}`,
  body,
  createdAt: '2026-10-15T10:00:00.000Z',
});

const SERVER_CHATS = [
  { id: 'g1', type: 'group', title: 'Команда', lastSeq: 2, lastMessage: message('g1', 2, 'u-bob', 'Как дела'), unreadCount: 0 },
  {
    id: 'd1',
    type: 'direct',
    title: null,
    lastSeq: 1,
    lastMessage: message('d1', 1, 'u-bob', 'Привет, личка'),
    unreadCount: 0,
    peer: { id: 'u-bob', name: 'Боб Собеседник', avatarUrl: '' },
  },
];

const GROUP_DTO = {
  id: 'g1',
  type: 'group',
  title: 'Команда',
  lastSeq: 2,
  members: [
    { userId: 'u-alice', name: 'Alice Tester', avatarUrl: '', role: 'owner' },
    { userId: 'u-bob', name: 'Боб Собеседник', avatarUrl: '', role: 'member' },
  ],
};

const DIRECT_DTO = {
  id: 'd1',
  type: 'direct',
  title: null,
  lastSeq: 1,
  members: [{ userId: 'u-bob', name: 'Боб Собеседник', avatarUrl: '', role: 'member' }],
};

// Сообщения чатов: g1 — от Боба, d1 — от Боба; мок-сервер отдаёт чаты и историю.
const mockServer = async (page, { messagesHandler } = {}) => {
  const requests = { chat: [], messages: [] };
  await page.route('**/api/chats', (route) => route.fulfill({ json: SERVER_CHATS }));
  await page.route('**/api/chats/*', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    requests.chat.push(id);
    return route.fulfill({ json: id === 'g1' ? GROUP_DTO : DIRECT_DTO });
  });
  await page.route('**/api/chats/*/messages**', async (route) => {
    if (route.request().method() === 'POST') {
      const { clientId, body } = route.request().postDataJSON();
      const chatId = new URL(route.request().url()).pathname.split('/')[3];
      const senderId = await sessionUserId(page);
      return route.fulfill({ status: 201, json: { ...message(chatId, 3, senderId, body), clientId } });
    }
    const id = new URL(route.request().url()).pathname.split('/')[3];
    requests.messages.push(id);
    if (messagesHandler) return messagesHandler(route, id);
    return route.fulfill({
      json: {
        messages: id === 'g1'
          ? [message('g1', 1, 'u-bob', 'Привет, команда'), message('g1', 2, 'u-bob', 'Как дела')]
          : [message('d1', 1, 'u-bob', 'Привет, личка')],
        hasMore: false,
      },
    });
  });
  return requests;
};

test('[UC-CHAT-02] открытие группы с сервера: название, история и имя автора чужих сообщений', async ({ page }) => {
  await mockServer(page);
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();

  await expect(page.locator('.dialog__header-title')).toHaveText('Команда');
  await expect(page.locator('.dialog__message')).toHaveCount(2);
  await expect(page.locator('.dialog__message').first()).toContainText('Привет, команда');
  await expect(page.locator('.dialog__message').first()).toContainText('Боб Собеседник');
});

test('[UC-CHAT-02] в заголовке группы под названием — число участников', async ({ page }) => {
  await mockServer(page);
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();

  await expect(page.locator('.dialog__header-meta')).toHaveText('2 участника');
});

test('[UC-CHAT-02] у direct-чата заголовок — имя собеседника, имя автора у сообщений не дублируется', async ({ page }) => {
  await mockServer(page);
  await login(page);

  await page.locator('.chat', { hasText: 'Боб Собеседник' }).click();

  await expect(page.locator('.dialog__header-title')).toHaveText('Боб Собеседник');
  await expect(page.locator('.dialog__message')).toHaveCount(1);
  await expect(page.locator('.dialog__header-meta')).toHaveCount(0);
  await expect(page.locator('.dialog__message')).toHaveText(/^Привет, личка\d{2}:\d{2}$/);
  await expect(page.locator('.dialog__message-author')).toHaveCount(0);
});

test('[UC-CHAT-02] пока история грузится, рядом с подписью видны скелетон-заглушки', async ({ page }) => {
  let release;
  const released = new Promise((resolve) => { release = resolve; });
  await mockServer(page, {
    messagesHandler: async (route) => {
      await released;
      await route.fulfill({ json: { messages: [message('g1', 1, 'u-bob', 'Привет, команда')], hasMore: false } });
    },
  });
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.locator('.dialog .skeleton').first()).toBeVisible();
  await expect(page.locator('.dialog .skeleton').first()).toHaveAttribute('aria-hidden', 'true');
  release();

  await expect(page.locator('.dialog__message')).toHaveCount(1);
  await expect(page.locator('.skeleton')).toHaveCount(0);
});

test('[UC-CHAT-02] пока история грузится, виден индикатор «Загрузка сообщений…»', async ({ page }) => {
  let release;
  const released = new Promise((resolve) => { release = resolve; });
  await mockServer(page, {
    messagesHandler: async (route) => {
      await released;
      await route.fulfill({ json: { messages: [message('g1', 1, 'u-bob', 'Привет, команда')], hasMore: false } });
    },
  });
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.getByText('Загрузка сообщений…')).toBeVisible();
  release();

  await expect(page.locator('.dialog__message')).toHaveCount(1);
  await expect(page.getByText('Загрузка сообщений…')).toHaveCount(0);
});

test('[UC-CHAT-02] сбой загрузки истории: сообщение и «Повторить», после которого сообщения загружаются', async ({ page }) => {
  let fail = true;
  await mockServer(page, {
    messagesHandler: (route) => (fail
      ? route.fulfill({ status: 500, json: { error: { code: 'internal' } } })
      : route.fulfill({ json: { messages: [message('g1', 1, 'u-bob', 'Привет, команда')], hasMore: false } })),
  });
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.getByText('Не удалось загрузить сообщения.')).toBeVisible();
  await expect(page.locator('.dialog__message')).toHaveCount(0);

  fail = false;
  await page.getByRole('button', { name: 'Повторить' }).click();

  await expect(page.locator('.dialog__message')).toHaveCount(1);
  await expect(page.getByText('Не удалось загрузить сообщения.')).toHaveCount(0);
});

test('[UC-CHAT-02] повторное открытие загруженного чата не делает новых запросов', async ({ page }) => {
  const requests = await mockServer(page);
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.locator('.dialog__message')).toHaveCount(2);
  await page.locator('.chat', { hasText: 'Боб Собеседник' }).click();
  await expect(page.locator('.dialog__message')).toHaveCount(1);
  await page.locator('.chat', { hasText: 'Команда' }).click();

  await expect(page.locator('.dialog__message')).toHaveCount(2);
  expect(requests.chat.filter((id) => id === 'g1')).toHaveLength(1);
  expect(requests.messages.filter((id) => id === 'g1')).toHaveLength(1);
});

test('[UC-MSG-01] отправка в серверном чате после загрузки истории добавляет сообщение в конец', async ({ page }) => {
  await mockServer(page);
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.locator('.dialog__message')).toHaveCount(2);
  await page.getByLabel('Сообщение').fill('Моё');
  await page.getByRole('button', { name: 'Send' }).click();

  await expect(page.locator('.dialog__message')).toHaveCount(3);
  await expect(page.locator('.dialog__message').last()).toHaveText(/^Моё\d{2}:\d{2}/);
  const sent = page.locator('.dialog__message').last().getByRole('img', { name: 'Отправлено' });
  await expect(sent).toBeVisible();
  // Галочка нейтральная (цвет метаданных своего пузыря), а не зелёная.
  await expect(sent).toHaveCSS('color', 'rgb(224, 227, 255)');
});

const clock = (iso) => {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

// Время в локальной зоне браузера (та же, что у Node): day — смещение в днях от сегодняшнего.
const localIso = (day, hour, minute) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day, hour, minute).toISOString();
};

test('[UC-MSG-04] у каждого сообщения видно время ЧЧ:ММ, дни разделены подписью («Вчера», «Сегодня»)', async ({ page }) => {
  const yesterday = localIso(1, 21, 30);
  const today = localIso(0, 0, 5);
  await mockServer(page, {
    messagesHandler: (route) => route.fulfill({
      json: { messages: [{ ...message('d1', 1, 'u-bob', 'Вчерашнее'), createdAt: yesterday }, { ...message('d1', 2, 'u-bob', 'Сегодняшнее'), createdAt: today }], hasMore: false },
    }),
  });
  await login(page);

  await page.locator('.chat', { hasText: 'Боб Собеседник' }).click();

  const bubbles = page.locator('.dialog__message');
  await expect(bubbles).toHaveCount(2);
  await expect(bubbles.nth(0).locator('time')).toHaveText(clock(yesterday));
  await expect(bubbles.nth(1).locator('time')).toHaveText(clock(today));
  await expect(page.getByTestId('day-separator')).toHaveText(['Вчера', 'Сегодня']);
});

test('[UC-MSG-04] группа: серия одного автора — имя у первого, аватар 28 px у последнего; свой пузырь акцентный с белым текстом', async ({ page }) => {
  const at = (minute) => localIso(0, 0, minute);
  await mockServer(page, {
    messagesHandler: async (route) => route.fulfill({
      json: {
        messages: [
          { ...message('g1', 1, 'u-bob', 'Раз'), createdAt: at(1) },
          { ...message('g1', 2, 'u-bob', 'Два'), createdAt: at(3) },
          { ...message('g1', 3, await sessionUserId(page), 'Ответ'), createdAt: at(4) },
        ],
        hasMore: false,
      },
    }),
  });
  await login(page);

  await page.locator('.chat', { hasText: 'Команда' }).click();

  const rows = page.getByRole('article');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0).locator('.dialog__message-author')).toHaveText('Боб Собеседник');
  // Цвет имени строится из --author-hue автора и токенов насыщенности/светлоты (светлая тема: 45% / 32%).
  const [actual, expected] = await rows.nth(0).locator('.dialog__message-author').evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = `hsl(${el.style.getPropertyValue('--author-hue')} 45% 32%)`;
    document.body.append(probe);
    const result = [getComputedStyle(el).color, getComputedStyle(probe).color];
    probe.remove();
    return result;
  });
  expect(actual).toBe(expected);
  await expect(rows.nth(1).locator('.dialog__message-author')).toHaveCount(0);
  await expect(rows.nth(0).locator('.avatar')).toHaveCount(0);
  const avatar = rows.nth(1).locator('.avatar');
  await expect(avatar).toHaveCount(1);
  const box = await avatar.boundingBox();
  expect([box.width, box.height]).toEqual([28, 28]);
  const own = rows.nth(2).locator('.dialog__message');
  await expect(own).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(own).toHaveCSS('background-color', 'rgb(79, 70, 229)');
});

// Длинная история группы g1: сообщения 1..100, страница — 50; сервер отдаёт последние до `before` (не включая).
const longHistoryHandler = ({ failOlder = () => false, total = 100 } = {}) => (route) => {
  const before = Number(new URL(route.request().url()).searchParams.get('before') ?? total + 1);
  if (before <= 51 && failOlder()) return route.fulfill({ status: 500, json: { error: { code: 'internal' } } });
  const older = Array.from({ length: total }, (_, i) => i + 1).filter((seq) => seq < before);
  const seqs = older.slice(-50);
  return route.fulfill({ json: { messages: seqs.map((seq) => message('g1', seq, 'u-bob', `Сообщение ${seq}`)), hasMore: older.length > seqs.length } });
};

// Пузырь сообщения по номеру (в группе внутри ещё имя автора, а после текста сразу идёт время ЧЧ:ММ, поэтому точное совпадение и \\b не подходят).
const bubble = (page, seq) => page.locator('.dialog__message').filter({ hasText: new RegExp(`Сообщение ${seq}(?:\\d\\d:\\d\\d|\\D|$)`) });

const openLongHistory = async (page, options = {}) => {
  const requests = await mockServer(page, { messagesHandler: longHistoryHandler(options) });
  await login(page);
  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(bubble(page, options.total ?? 100)).toBeVisible();
  return requests;
};

test('[UC-MSG-04] длинная история: лента открывается внизу, прокрутка вверх подгружает старые без прыжка позиции', async ({ page }) => {
  await openLongHistory(page);
  const log = page.getByRole('log', { name: 'Сообщения' });
  await expect(page.locator('.dialog__message')).toHaveCount(50);

  // Положение сообщения 51 у верхнего края окна, замеренное синхронно с прокруткой, до прихода подкачки.
  const offsetBefore = await bubble(page, 51).evaluate((el) => {
    const content = el.closest('[role="log"]');
    content.scrollTop = 0;
    return el.getBoundingClientRect().top - content.getBoundingClientRect().top;
  });

  await expect(page.locator('.dialog__message')).toHaveCount(100);
  const anchor = bubble(page, 51);
  // После подкачки сообщение 51 остаётся на том же месте окна, а не уезжает в начало истории; допуск 40 px — на подпиксельные округления.
  const offset = await anchor.evaluate((el) => el.getBoundingClientRect().top - el.closest('[role="log"]').getBoundingClientRect().top);
  expect(Math.abs(offset - offsetBefore)).toBeLessThan(40);
  expect(await log.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
});

test('[UC-MSG-04] конец истории: после подкачки неполной страницы новых запросов при прокрутке вверх нет', async ({ page }) => {
  const requests = await openLongHistory(page, { total: 75 });
  const log = page.getByRole('log', { name: 'Сообщения' });

  await log.evaluate((el) => { el.scrollTop = 0; });
  await expect(page.locator('.dialog__message')).toHaveCount(75);
  const calls = requests.messages.length;
  await log.evaluate((el) => { el.scrollTop = 0; el.dispatchEvent(new Event('scroll')); });

  // Дымовая проверка: отрицательный результат нельзя дождаться; точная проверка остановки — в unit-тестах Dialog.
  await page.waitForTimeout(300);
  expect(requests.messages).toHaveLength(calls);
  await expect(page.getByText('Загрузка старых сообщений…')).toHaveCount(0);
});

test('[UC-MSG-04] сбой подкачки: сообщение и «Повторить», после которого старые сообщения появляются', async ({ page }) => {
  let fail = true;
  await openLongHistory(page, { failOlder: () => fail });
  const log = page.getByRole('log', { name: 'Сообщения' });

  await log.evaluate((el) => { el.scrollTop = 0; });
  await expect(page.getByText('Не удалось загрузить старые сообщения.')).toBeVisible();
  await expect(page.locator('.dialog__message')).toHaveCount(50);

  fail = false;
  await page.getByRole('button', { name: 'Повторить' }).click();

  await expect(page.locator('.dialog__message')).toHaveCount(100);
  await expect(page.getByText('Не удалось загрузить старые сообщения.')).toHaveCount(0);
});

// Лента из 60 чужих сообщений, из них 30 непрочитанных: граница — seq 31.
const openLongUnreadChat = async (page, unreadCount) => {
  const history = Array.from({ length: 60 }, (_, index) => message('g1', index + 1, 'u-bob', `Сообщение ${index + 1}`));
  await mockServer(page, {
    messagesHandler: (route) => route.fulfill({ json: { messages: history, hasMore: false } }),
  });
  await page.route('**/api/chats', (route) => route.fulfill({
    json: [{ ...SERVER_CHATS[0], lastSeq: 60, lastMessage: history[59], unreadCount }],
  }));
  await login(page);
  await page.locator('.chat', { hasText: 'Команда' }).click();
};

test('[UC-MSG-04] открытие чата с непрочитанными: лента встаёт на метку «Новые сообщения», кнопка «вниз» ведёт к последнему', async ({ page }) => {
  await openLongUnreadChat(page, 30);

  const marker = page.getByTestId('unread-marker');
  await expect(marker).toHaveText('Новые сообщения');
  await expect(marker).toBeInViewport();
  await expect(page.locator('.dialog__message', { hasText: /^Сообщение 31\d{2}:\d{2}$/ })).toBeInViewport();
  await expect(page.locator('.dialog__message', { hasText: /^Сообщение 60\d{2}:\d{2}$/ })).not.toBeInViewport();

  await page.getByRole('button', { name: 'Вниз' }).click();

  await expect(page.locator('.dialog__message', { hasText: /^Сообщение 60\d{2}:\d{2}$/ })).toBeInViewport();
  await expect(page.getByRole('button', { name: /^Вниз/ })).toHaveCount(0);
  await expect(marker).toHaveCount(1);
});

test('[UC-MSG-04] чат без непрочитанных открывается внизу, метки и кнопки «вниз» нет', async ({ page }) => {
  await openLongUnreadChat(page, 0);

  await expect(page.locator('.dialog__message', { hasText: /^Сообщение 60\d{2}:\d{2}$/ })).toBeInViewport();
  await expect(page.getByTestId('unread-marker')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Вниз/ })).toHaveCount(0);
});
