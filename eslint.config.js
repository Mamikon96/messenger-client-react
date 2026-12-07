// Конфиг ESLint 9 (flat): базовые правила, React, доступность, тесты и архитектурные правила FE-D25.
// Тесты архитектурных правил: scripts/eslint-rules.test.js. Решения: FE-D25, FE-D61 (правила компилятора React), FE-D62 (ESLint 9.x).
const js = require('@eslint/js');
const globals = require('globals');
const react = require('eslint-plugin-react');
const reactHooks = require('eslint-plugin-react-hooks');
const jsxA11y = require('eslint-plugin-jsx-a11y');
const testingLibrary = require('eslint-plugin-testing-library');
const vitest = require('@vitest/eslint-plugin');

const FETCH_MESSAGE =
  'Почему: HTTP живёт только в src/app/services/ (.ai/rules/patterns.md, «Слои и зависимости»). Как исправить: вынесите запрос в src/app/services/*Api.js через apiRequest; компонент или thunk вызывает сервис.';
const LAYERS_MESSAGE =
  'Почему: services/ и reducers/ не зависят от UI: импорты идут modules → reducers → services (.ai/rules/patterns.md). Как исправить: передайте нужное параметром или вынесите общее в services/ или reducers/.';
const STORE_MESSAGE =
  'Почему: слайсы не импортируют store.js: store собирает слайсы, обратная зависимость даёт цикл (.ai/rules/patterns.md). Как исправить: получайте состояние через getState в thunk или через селектор, а не из store.';
const CONSOLE_LOG_MESSAGE =
  'Почему: console.log не остаётся в коде проекта (.ai/rules/code-style.md). Как исправить: удалите вызов; для диагностики используйте тест, для ошибок — console.error.';

// Глобалы окружения браузера, которые легко принять за локальные переменные (список прежнего react-app)
const CONFUSING_BROWSER_GLOBALS = [
  'addEventListener', 'blur', 'close', 'closed', 'confirm', 'defaultStatus', 'defaultstatus', 'event', 'external', 'find', 'focus',
  'frameElement', 'frames', 'history', 'innerHeight', 'innerWidth', 'length', 'location', 'locationbar', 'menubar', 'moveBy', 'moveTo',
  'name', 'onblur', 'onerror', 'onfocus', 'onload', 'onresize', 'onunload', 'open', 'opener', 'opera', 'outerHeight', 'outerWidth',
  'pageXOffset', 'pageYOffset', 'parent', 'print', 'removeEventListener', 'resizeBy', 'resizeTo', 'screen', 'screenLeft', 'screenTop',
  'screenX', 'screenY', 'scroll', 'scrollbars', 'scrollBy', 'scrollTo', 'scrollX', 'scrollY', 'self', 'status', 'statusbar', 'stop',
  'toolbar', 'top',
];

// Правила ядра ESLint, которые раньше давал eslint-config-react-app (уровень warn там — у нас error: приёмка идёт с --max-warnings=0).
// Не возвращены: import/*, @typescript-eslint/*, flowtype/*, require.ensure/System.import (причины — FE-D62).
const CORE_RULES = {
  'array-callback-return': 'error',
  'default-case': ['error', { commentPattern: '^no default$' }],
  'dot-location': ['error', 'property'],
  eqeqeq: ['error', 'smart'],
  'new-parens': 'error',
  'no-array-constructor': 'error',
  'no-caller': 'error',
  'no-eval': 'error',
  'no-extend-native': 'error',
  'no-extra-bind': 'error',
  'no-extra-label': 'error',
  'no-implied-eval': 'error',
  'no-iterator': 'error',
  'no-label-var': 'error',
  'no-labels': ['error', { allowLoop: true, allowSwitch: false }],
  'no-lone-blocks': 'error',
  'no-loop-func': 'error',
  'no-mixed-operators': [
    'error',
    {
      groups: [['&', '|', '^', '~', '<<', '>>', '>>>'], ['==', '!=', '===', '!==', '>', '>=', '<', '<='], ['&&', '||'], ['in', 'instanceof']],
      allowSamePrecedence: false,
    },
  ],
  'no-multi-str': 'error',
  'no-new-func': 'error',
  'no-object-constructor': 'error',
  'no-new-wrappers': 'error',
  'no-octal-escape': 'error',
  'no-restricted-globals': ['error', ...CONFUSING_BROWSER_GLOBALS],
  'no-restricted-syntax': ['error', 'WithStatement'],
  'no-script-url': 'error',
  'no-self-compare': 'error',
  'no-sequences': 'error',
  'no-template-curly-in-string': 'error',
  'no-throw-literal': 'error',
  'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true, allowTaggedTemplates: true }],
  'no-unused-vars': ['error', { args: 'none', ignoreRestSiblings: true }], // `const { a: _, ...rest }` — способ исключить поле
  'no-use-before-define': ['error', { functions: false, classes: false, variables: false }],
  'no-useless-computed-key': 'error',
  'no-useless-concat': 'error',
  'no-useless-constructor': 'error',
  'no-useless-rename': 'error',
  strict: ['error', 'never'],
};

const TEST_FILES = ['src/**/*.test.js', 'src/setupTests.js', 'src/**/__mocks__/*.js'];
const modulesImportPattern = { group: ['**/modules', '**/modules/**'], message: LAYERS_MESSAGE };

module.exports = [
  { ignores: ['build/**', 'coverage/**', 'test-results/**', 'playwright-report/**', '.qa/**'] },
  js.configs.recommended,
  {
    // По умолчанию — Node (скрипты, e2e, mock-bff, конфиги, CommonJS)
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'commonjs', globals: globals.node },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: CORE_RULES,
  },
  {
    // Playwright: код внутри page.evaluate выполняется в браузере и использует его глобалы
    files: ['e2e/**/*.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
  {
    // Тесты node:test: строки с `${…}` — тестовые данные (FE-D26)
    files: ['scripts/**/*.test.js'],
    rules: { 'no-template-curly-in-string': 'off' },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node },
  },
  {
    // Приложение: ES-модули, JSX, React
    files: ['src/**/*.js'],
    plugins: { react, 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      ...reactHooks.configs.flat.recommended.rules,
      'react/prop-types': 'off', // проект на JS без PropTypes
      'react/jsx-pascal-case': ['error', { allowAllCaps: true }],
      'react/no-typos': 'error',
      'react/style-prop-object': 'error',
      'jsx-a11y/anchor-is-valid': ['error', { aspects: ['noHref', 'invalidHref'] }],
      'jsx-a11y/aria-role': ['error', { ignoreNonDOM: true }],
      // Автофокус в проекте — осознанный приём: форма раскрывается по действию пользователя (CreateGroup), фокус ожидаем
      'jsx-a11y/no-autofocus': 'off',
      'no-restricted-syntax': [
        'error',
        'WithStatement',
        { selector: "CallExpression[callee.object.name='console'][callee.property.name='log']", message: CONSOLE_LOG_MESSAGE },
      ],
    },
  },
  {
    // HTTP только в services/; в тестах fetch подменяют моками
    files: ['src/**/*.js'],
    ignores: ['src/app/services/**', 'src/**/*.test.js', 'src/setupTests.js'],
    rules: {
      'no-restricted-globals': ['error', ...CONFUSING_BROWSER_GLOBALS, { name: 'fetch', message: FETCH_MESSAGE }],
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'fetch', message: FETCH_MESSAGE },
        { object: 'globalThis', property: 'fetch', message: FETCH_MESSAGE },
      ],
    },
  },
  {
    files: ['src/app/services/**/*.js'],
    rules: { 'no-restricted-imports': ['error', { patterns: [modulesImportPattern] }] },
  },
  {
    files: ['src/app/reducers/**/*.js'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [modulesImportPattern, { group: ['**/store', '**/store.js'], message: STORE_MESSAGE }] }],
    },
  },
  {
    // Unit-тесты (Vitest + Testing Library); глобалы vitest включены в vite.config.mjs (globals: true)
    files: TEST_FILES,
    plugins: { vitest, 'testing-library': testingLibrary },
    languageOptions: { globals: { ...globals.vitest, ...globals.node } },
    rules: {
      ...vitest.configs.recommended.rules,
      ...testingLibrary.configs['flat/react'].rules,
    },
  },
];
