const { test, expect } = require('@playwright/test');
const { login, MOCK_USER_NAME, sessionUserId, userMenuButton } = require('./helpers/auth');
const { BOB } = require('./helpers/people');

// Группа из одного чата в памяти страницы: список, карточка (владелец — вошедший), пустая история.
const mockGroup = async (page) => {
  let meIdPromise;
  const getMeId = () => (meIdPromise ||= sessionUserId(page));
  await page.route(/\/api\/chats(\/|\?|$)/, async (route) => {
    const parts = new URL(route.request().url()).pathname.split('/').filter(Boolean);
    if (parts.length === 2) return route.fulfill({ json: [{ id: 'g1', type: 'group', title: 'Команда', lastSeq: 0, lastMessage: null, unreadCount: 0 }] });
    if (parts.length === 3) {
      return route.fulfill({
        json: {
          id: 'g1',
          type: 'group',
          title: 'Команда',
          lastSeq: 0,
          members: [
            { userId: await getMeId(), name: MOCK_USER_NAME, avatarUrl: '', role: 'owner' },
            { userId: BOB.id, name: BOB.name, avatarUrl: '', role: 'member' },
          ],
        },
      });
    }
    if (parts[3] === 'messages') return route.fulfill({ json: { messages: [], hasMore: false } });
    return route.fulfill({ status: 404, json: { error: { code: 'not_found' } } });
  });
};

const openGroup = async (page, viewport) => {
  await page.setViewportSize(viewport);
  await mockGroup(page);
  await login(page);
  await page.locator('.chat', { hasText: 'Команда' }).click();
  await expect(page.locator('.dialog__header-title')).toHaveText('Команда');
  await expect(page.locator('.dialog__header').getByText('2 участника')).toBeVisible();
};

test.describe('раскладка экрана', () => {
  test('шапки списка и чата — по 56 px и на одной линии', async ({ page }) => {
    await openGroup(page, { width: 1440, height: 900 });

    const list = await page.locator('.header').boundingBox();
    const chat = await page.locator('.dialog__header').boundingBox();
    expect(list.height).toBe(56);
    expect(chat.height).toBe(56);
    expect(chat.y).toBe(list.y);
  });

  test('шапка чата: аватар, название, число участников, кнопки действий', async ({ page }) => {
    await openGroup(page, { width: 1440, height: 900 });

    const header = page.locator('.dialog__header');
    await expect(header.getByText('2 участника')).toBeVisible();
    await expect(header.getByRole('button', { name: 'Пригласить' })).toBeVisible();
    await expect(header.getByRole('button', { name: 'Управление группой' })).toBeVisible();
  });

  test('у диалога нет рамки', async ({ page }) => {
    await openGroup(page, { width: 1440, height: 900 });

    const widths = await page.locator('.dialog').evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth];
    });
    expect(widths).toEqual(['0px', '0px', '0px', '0px']);
  });

  test('колонка списка: не уже 280 px на 768, не шире 380 px на 1440', async ({ page }) => {
    await openGroup(page, { width: 768, height: 1024 });
    expect((await page.locator('.chats').boundingBox()).width).toBeGreaterThanOrEqual(280);

    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.locator('.chats').boundingBox()).width).toBeLessThanOrEqual(380);
  });

  test('колонки тянутся до низа окна', async ({ page }) => {
    await openGroup(page, { width: 1440, height: 900 });

    for (const selector of ['.chats', '.dialog']) {
      const box = await page.locator(selector).boundingBox();
      expect(box.y + box.height).toBe(900);
    }
  });

  test('на узком экране шапка списка видна только без открытого чата', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await mockGroup(page);
    await login(page);
    await expect(page.locator('.header')).toBeVisible();

    await page.locator('.chat', { hasText: 'Команда' }).click();
    await expect(page.locator('.dialog__header-title')).toHaveText('Команда');
    await expect(page.locator('.dialog__header').getByText('2 участника')).toBeVisible();
    await expect(page.locator('.header')).toBeHidden();
  });

  test('меню пользователя открывается из шапки над списком', async ({ page }) => {
    await openGroup(page, { width: 1440, height: 900 });

    const trigger = await userMenuButton(page).boundingBox();
    const chats = await page.locator('.chats').boundingBox();
    expect(trigger.y + trigger.height).toBeLessThanOrEqual(chats.y);

    await userMenuButton(page).click();
    await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();
    await expect(page.locator('.header').getByRole('button', { name: 'Выйти' })).toBeVisible();
  });
});
