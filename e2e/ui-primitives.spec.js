const { test, expect } = require('@playwright/test');
const { login } = require('./helpers/auth');

test('[UC-UI-01] кнопка при фокусе с клавиатуры получает видимую обводку', async ({ page }) => {
  await login(page);
  await page.keyboard.press('Tab');
  const focused = page.locator(':focus-visible');
  await expect(focused).toHaveCount(1);
  const outline = await focused.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThan(0);
});

test('[UC-UI-01] поле поиска людей при фокусе получает обводку акцентным цветом темы', async ({ page }) => {
  await login(page);
  const input = page.getByRole('textbox', { name: 'Поиск людей' });
  await input.focus();
  const { outline, accent } = await input.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--color-accent)';
    document.body.appendChild(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return { outline: getComputedStyle(el).outlineColor, accent };
  });
  expect(outline).toBe(accent);
});

// Значение токена, приведённое браузером к вычисленному цвету.
const computedToken = (page, token, property) => page.evaluate(({ token, property }) => {
  const probe = document.createElement('span');
  probe.style[property] = `var(${token})`;
  document.body.appendChild(probe);
  const value = getComputedStyle(probe)[property];
  probe.remove();
  return value;
}, { token, property });

test('[UC-UI-01] граница поля ввода берётся из токена --color-border-input', async ({ page }) => {
  await page.goto('/');
  const input = page.getByLabel('Логин');
  await expect(input).toBeVisible();
  const border = await input.evaluate((el) => getComputedStyle(el).borderTopColor);
  expect(border).toBe(await computedToken(page, '--color-border-input', 'color'));
});

test('[UC-UI-01] в тёмной теме фон primary-кнопки берётся из токена --color-accent-strong', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const button = page.getByRole('button', { name: 'Войти', exact: true });
  await expect(button).toBeVisible();
  const background = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(background).toBe(await computedToken(page, '--color-accent-strong', 'color'));
});
