const { test, expect } = require('@playwright/test');
const { login, userMenuButton, MOCK_USER_NAME, sessionUserId } = require('./helpers/auth');
const { BOB, mockPeopleServer, openDirectChat } = require('./helpers/people');

const CHAT = { id: 'd-bob', type: 'direct', title: null, lastSeq: 0, lastMessage: null, unreadCount: 0, peer: BOB };

const chatRow = (page) => page.locator('.chat', { hasText: BOB.name });
const backButton = (page) => page.getByRole('button', { name: 'Назад', exact: true });
const pathOf = (page) => new URL(page.url()).pathname;

const openMessenger = async (page, viewport = { width: 1280, height: 800 }) => {
  await page.setViewportSize(viewport);
  await mockPeopleServer(page, { chats: [{ ...CHAT }] });
  await login(page);
};

test.describe('адрес чата в URL', () => {
  // Запросы мока могут быть в полёте, когда тест уже закончился.
  test.afterEach(async ({ page }) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test('[UC-CHAT-02] выбор чата меняет адрес на /chat/<id>', async ({ page }) => {
    await openMessenger(page);

    await chatRow(page).click();

    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    expect(pathOf(page)).toBe('/chat/d-bob');
  });

  test('[UC-CHAT-02] перезагрузка на /chat/<id> снова открывает этот чат', async ({ page }) => {
    await openMessenger(page);
    await chatRow(page).click();
    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    await page.waitForLoadState('networkidle');

    await page.reload();

    await expect(userMenuButton(page)).toBeVisible();
    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    await expect(page.locator('.chat._active')).toContainText(BOB.name);
    expect(pathOf(page)).toBe('/chat/d-bob');
  });

  test('[UC-CHAT-02] прямая ссылка на чат из списка открывает его после входа', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mockPeopleServer(page, { chats: [{ ...CHAT }] });
    await page.goto('/chat/d-bob');
    await page.getByLabel('Логин').fill('alice');
    await page.getByLabel('Пароль').fill('correct-horse-1');
    await page.getByRole('button', { name: 'Войти', exact: true }).click();

    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    expect(pathOf(page)).toBe('/chat/d-bob');
  });

  test('[UC-CHAT-02] неизвестный адрес ведёт на «/»', async ({ page }) => {
    await openMessenger(page);

    await page.goto('/no/such/page');

    await expect(userMenuButton(page)).toBeVisible();
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('[UC-CHAT-02] чат вне списка ведёт на «/», диалог не открывается', async ({ page }) => {
    await openMessenger(page);

    await page.goto('/chat/not-mine');

    await expect(userMenuButton(page)).toBeVisible();
    await expect.poll(() => pathOf(page)).toBe('/');
    await expect(page.getByText('Чат не выбран')).toBeVisible();
    await expect(page.locator('.chat._active')).toHaveCount(0);
  });

  test('[UC-UI-02] на узком экране «Назад» и системная назад возвращают к списку, фокус на строке чата', async ({ page }) => {
    await openMessenger(page, { width: 375, height: 700 });

    await chatRow(page).click();
    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    await backButton(page).click();

    await expect(chatRow(page)).toBeVisible();
    await expect(page.locator('.dialog')).toBeHidden();
    expect(pathOf(page)).toBe('/');
    await expect(chatRow(page)).toBeFocused();

    await chatRow(page).click();
    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);
    await page.goBack();

    await expect(chatRow(page)).toBeVisible();
    await expect(page.locator('.dialog')).toBeHidden();
    expect(pathOf(page)).toBe('/');
    await expect(chatRow(page)).toBeFocused();
  });

  test('[UC-UI-02] «Назад» после прямой ссылки на чат ведёт на «/», а не из приложения', async ({ page }) => {
    await openMessenger(page, { width: 375, height: 700 });
    await page.goto('/chat/d-bob');
    await expect(page.locator('.dialog__header-title')).toHaveText(BOB.name);

    await backButton(page).click();

    await expect(chatRow(page)).toBeVisible();
    expect(pathOf(page)).toBe('/');
  });

  test('[UC-CHAT-02] создание direct-чата ведёт на /chat/<id>', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await mockPeopleServer(page);
    await login(page);

    await openDirectChat(page, BOB);

    expect(pathOf(page)).toBe(`/chat/d-${BOB.id}`);
  });

  test('[UC-CHAT-02] создание группы ведёт на /chat/<id>', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.route(/\/api\/chats(\/|\?|$)/, async (route) => {
      const request = route.request();
      const parts = new URL(request.url()).pathname.split('/').filter(Boolean);
      if (parts.length === 2 && request.method() === 'GET') return route.fulfill({ json: [] });
      if (parts.length === 2 && request.method() === 'POST') {
        const meId = await sessionUserId(page);
        return route.fulfill({
          status: 201,
          json: { id: 'g-new', type: 'group', title: 'Команда', lastSeq: 0, members: [{ userId: meId, name: MOCK_USER_NAME, avatarUrl: '', role: 'owner' }] },
        });
      }
      return route.fulfill({ status: 404, json: { error: { code: 'not_found' } } });
    });
    await login(page);

    await page.getByRole('button', { name: 'Новая группа' }).click();
    await page.getByLabel('Название').fill('Команда');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();

    await expect(page.locator('.dialog__header-title')).toHaveText('Команда');
    expect(pathOf(page)).toBe('/chat/g-new');
  });
});
