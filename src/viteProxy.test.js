import { getProxyTarget } from '../vite.config.mjs';

describe('getProxyTarget', () => {
  it('по умолчанию — реальный бэкенд на 3333', () => {
    expect(getProxyTarget({})).toBe('http://localhost:3333');
  });

  it('BACKEND_URL переопределяет цель (mock-BFF)', () => {
    expect(getProxyTarget({ BACKEND_URL: 'http://localhost:3334' })).toBe('http://localhost:3334');
  });

  it('пустой BACKEND_URL считается незаданным', () => {
    expect(getProxyTarget({ BACKEND_URL: '' })).toBe('http://localhost:3333');
  });
});
