// Тесты архитектурных правил ESLint (FE-D25): правило срабатывает в своей зоне и молчит вне её. node --test scripts/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ESLint } = require('eslint');

const root = path.join(__dirname, '..');
const eslint = new ESLint({ cwd: root });

test('конфиг линтера — flat eslint.config.js, без eslintConfig в package.json', () => {
  assert.ok(fs.existsSync(path.join(root, 'eslint.config.js')), 'нет eslint.config.js');
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.eslintConfig, undefined, 'eslintConfig остался в package.json');
  assert.equal(pkg.devDependencies['eslint-config-react-app'], undefined, 'eslint-config-react-app не удалён');
});

// Сообщения только от архитектурных правил: прочие (no-unused-vars и т. п.) к проверке не относятся
const ARCH_RULES = ['no-restricted-imports', 'no-restricted-globals', 'no-restricted-properties', 'no-restricted-syntax'];
const archMessages = async (filePath, code) => {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => ARCH_RULES.includes(m.ruleId));
};

const expectViolation = async (filePath, code, ruleId) => {
  const messages = await archMessages(filePath, code);
  assert.equal(messages.length, 1, `${filePath}: ожидалось одно нарушение ${ruleId}, получено ${JSON.stringify(messages)}`);
  assert.equal(messages[0].ruleId, ruleId);
  assert.equal(messages[0].severity, 2, 'нарушение архитектуры — ошибка, а не предупреждение');
  assert.match(messages[0].message, /Почему:.*Как исправить:/s, 'сообщение объясняет причину и исправление');
};
const expectClean = async (filePath, code) => {
  assert.deepEqual(await archMessages(filePath, code), [], `${filePath}: не ожидалось нарушений`);
};

test('fetch в компоненте — ошибка', () =>
  expectViolation('src/app/modules/chat/Chat.js', 'export const load = () => fetch("/api/chats");\n', 'no-restricted-globals'));

test('window.fetch в слайсе — ошибка', () =>
  expectViolation('src/app/reducers/chats.js', 'export const load = () => window.fetch("/api/chats");\n', 'no-restricted-properties'));

test('fetch в services/ — разрешён', () =>
  expectClean('src/app/services/chatsApi.js', 'export const load = () => fetch("/api/chats");\n'));

test('fetch в тестах — разрешён (моки сети)', () =>
  expectClean('src/app/modules/chat/Chat.test.js', 'global.fetch = vi.fn();\nfetch("/api/chats");\n'));

test('services/ импортирует modules/ — ошибка', () =>
  expectViolation('src/app/services/chatsApi.js', 'import Chat from "../modules/chat/Chat";\nexport default Chat;\n', 'no-restricted-imports'));

test('reducers/ импортирует modules/ — ошибка', () =>
  expectViolation('src/app/reducers/chats.js', 'import { Button } from "../modules/ui/button/Button";\nexport default Button;\n', 'no-restricted-imports'));

test('слайс импортирует store — ошибка', () =>
  expectViolation('src/app/reducers/chats.js', 'import { store } from "../store";\nexport default store;\n', 'no-restricted-imports'));

test('reducers/ импортирует services/ — разрешено', () =>
  expectClean('src/app/reducers/auth.js', 'import { fetchSession } from "../services/authApi";\nexport default fetchSession;\n'));

test('modules/ импортирует reducers/ и modules/ — разрешено', () =>
  expectClean(
    'src/app/modules/chat/Chat.js',
    'import { selectChats } from "../../reducers/chats";\nimport { Button } from "../ui/button/Button";\nexport { selectChats, Button };\n',
  ));

test('console.log в коде src/ — ошибка', () =>
  expectViolation('src/app/modules/chat/Chat.js', 'export const f = (x) => { console.log(x); return x; };\n', 'no-restricted-syntax'));

test('console.log в тестах src/ — тоже ошибка', () =>
  expectViolation('src/app/modules/chat/Chat.test.js', 'test("x", () => { console.log(1); expect(1).toBe(1); });\n', 'no-restricted-syntax'));

test('console.error и console.warn — не ограничены', () =>
  expectClean('src/app/modules/chat/Chat.js', 'export const f = (e) => { console.error(e); console.warn(e); };\n'));

test('vi — глобал vitest в тестах и setupTests', async () => {
  for (const filePath of ['src/app/modules/chat/Chat.test.js', 'src/setupTests.js']) {
    const [result] = await eslint.lintText('vi.fn();\n', { filePath });
    assert.deepEqual(result.messages.filter((m) => m.ruleId === 'no-undef'), [], `${filePath}: vi не объявлен`);
  }
});

test('react-hooks: правила компилятора включены (FE-D61)', async () => {
  const config = await eslint.calculateConfigForFile('src/app/modules/chat/Chat.js');
  assert.ok(config.rules['react-hooks/rules-of-hooks'], 'rules-of-hooks выключено');
  assert.ok(config.rules['react-hooks/exhaustive-deps'], 'exhaustive-deps выключено');
  assert.ok(config.rules['react-hooks/purity'], 'правило компилятора purity выключено');
});

test('правила Testing Library и Vitest — только в unit-тестах src/', async () => {
  const hasPlugin = (config) => Object.keys(config.rules).some((r) => r.startsWith('testing-library/') || r.startsWith('vitest/'));
  for (const filePath of ['e2e/smoke.spec.js', 'scripts/check-fast.test.js']) {
    assert.equal(hasPlugin(await eslint.calculateConfigForFile(filePath)), false, `${filePath}: правила testing-library/vitest не должны применяться`);
  }
  assert.equal(hasPlugin(await eslint.calculateConfigForFile('src/app/modules/chat/Chat.test.js')), true);
});

const lintRule = async (filePath, code, ruleId) => {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.ruleId === ruleId);
};

test('core-правила прежнего react-app сохранены: eqeqeq (smart), no-eval, no-use-before-define', async () => {
  assert.equal((await lintRule('scripts/x.js', 'module.exports = (a, b) => a == b;\n', 'eqeqeq')).length, 1);
  assert.equal((await lintRule('scripts/x.js', 'module.exports = (a) => a == null;\n', 'eqeqeq')).length, 0, 'smart допускает сравнение с null');
  assert.equal((await lintRule('scripts/x.js', 'module.exports = (s) => eval(s);\n', 'no-eval')).length, 1);
  assert.equal((await lintRule('scripts/x.js', 'module.exports = () => x;\nconst x = 1;\n', 'no-use-before-define')).length, 0, 'variables: false — обращение из вложенной функции допустимо');
  assert.equal((await lintRule('scripts/x.js', 'console.error(x);\nvar x = 1;\n', 'no-use-before-define')).length, 1, 'в той же области видимости — ошибка');
});

test('confusing-browser-globals ограничены везде, fetch — только вне services/, тестов и вспомогательных зон', async () => {
  const names = (config) => (config.rules['no-restricted-globals'] || []).slice(1).map((g) => (typeof g === 'string' ? g : g.name));
  for (const filePath of ['src/app/services/chatsApi.js', 'src/app/modules/chat/Chat.test.js', 'e2e/smoke.spec.js', 'scripts/check-fast.js', 'mock-bff/server.js']) {
    const list = names(await eslint.calculateConfigForFile(filePath));
    assert.ok(list.includes('location') && list.includes('status'), `${filePath}: confusing-browser-globals не ограничены`);
    assert.ok(!list.includes('fetch'), `${filePath}: fetch здесь разрешён (FE-D25)`);
  }
});
