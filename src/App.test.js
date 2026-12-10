import { StrictMode, useEffect } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router';
import { configureStore } from '@reduxjs/toolkit';
import App from './App';
import activeChatIdReducer, { chatSelected } from './app/reducers/activeChatId';
import authReducer, { sessionClosed, userSwitched } from './app/reducers/auth';
import * as authApi from './app/services/authApi';
import { LocationProbe } from './testUtils/LocationProbe';

const typist = userEvent.setup();

vi.mock('./app/services/authApi');
vi.mock('./app/modules/header/Header', () => ({ default: () => <div>header</div> }));
const { mockMessengerMounts } = vi.hoisted(() => ({ mockMessengerMounts: vi.fn() }));
vi.mock('./app/modules/messenger/Messenger', async () => {
  const { Link } = await import('react-router');
  return {
    default: function MessengerMock() {
      useEffect(() => { mockMessengerMounts(); }, []);
      return <div>messenger<Link to="/">к списку</Link></div>;
    },
  };
});

const user = { id: '1', login: 'ann', firstName: 'Ann', lastName: '', name: 'Ann', avatarUrl: '' };

const renderApp = (wrapper = ({ children }) => children, path = '/') => {
  const store = configureStore({ reducer: { auth: authReducer, activeChatId: activeChatIdReducer } });
  const Wrapper = wrapper;
  const view = render(
    <Provider store={store}>
      <Wrapper>
        <MemoryRouter initialEntries={[path]}>
          <App />
          <LocationProbe />
        </MemoryRouter>
      </Wrapper>
    </Provider>
  );
  return { ...view, store };
};

describe('App: смена пользователя', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('userSwitched перемонтирует Messenger (загрузка чатов и сокет — заново для нового пользователя)', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    const { store } = renderApp();
    expect(await screen.findByText('messenger')).toBeInTheDocument();
    expect(mockMessengerMounts).toHaveBeenCalledTimes(1);

    act(() => {
      store.dispatch(userSwitched({ ...user, id: '2', name: 'Bob' }));
    });

    await waitFor(() => expect(mockMessengerMounts).toHaveBeenCalledTimes(2));
  });
});

describe('App: раскладка мессенджера', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('шапка и мессенджер — в одной сетке; открытый чат помечает её _chat-open', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    const { store } = renderApp();
    expect(await screen.findByText('messenger')).toBeInTheDocument();

    const grid = screen.getByTestId('app');
    expect(grid).toHaveClass('_messenger');
    expect(grid).not.toHaveClass('_chat-open');
    expect(grid).toContainElement(screen.getByText('header'));

    act(() => {
      store.dispatch(chatSelected('c1'));
    });
    expect(grid).toHaveClass('_chat-open');
  });
});

describe('App: гейт входа', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('loading: пока идёт проверка сессии — «Загрузка…»', () => {
    authApi.fetchSession.mockReturnValue(new Promise(() => {}));
    renderApp();

    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    expect(screen.queryByText('messenger')).not.toBeInTheDocument();
  });

  it('anonymous: экран входа — форма логина и пароля, без кнопок провайдеров и блока ошибки', async () => {
    authApi.fetchSession.mockResolvedValue(null);
    renderApp();

    expect(await screen.findByRole('button', { name: 'Войти' })).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('messenger')).not.toBeInTheDocument();
  });

  it('sessionClosed: вместо мессенджера экран входа с сообщением о закрытой сессии', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    const { store } = renderApp();
    expect(await screen.findByText('messenger')).toBeInTheDocument();

    act(() => {
      store.dispatch(sessionClosed());
    });

    expect(screen.getByRole('status')).toHaveTextContent('Сессия завершена. Войдите снова.');
    expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument();
    expect(screen.queryByText('messenger')).not.toBeInTheDocument();
  });

  it('authenticated: показывает мессенджер', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    renderApp();

    expect(await screen.findByText('messenger')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Войти' })).not.toBeInTheDocument();
  });

  it('error: сообщение и «Повторить», повтор снова проверяет сессию', async () => {
    authApi.fetchSession.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(user);
    renderApp();

    expect(
      await screen.findByText('Не удалось проверить сессию. Проверьте соединение и попробуйте снова.')
    ).toBeInTheDocument();
    expect(authApi.fetchSession).toHaveBeenCalledTimes(1);

    await typist.click(screen.getByRole('button', { name: 'Повторить' }));

    expect(await screen.findByText('messenger')).toBeInTheDocument();
    expect(authApi.fetchSession).toHaveBeenCalledTimes(2);
  });

  it('StrictMode: двойной вызов эффекта не оставляет в loading', async () => {
    authApi.fetchSession.mockResolvedValue(null);
    renderApp(({ children }) => <StrictMode>{children}</StrictMode>);

    await waitFor(() => expect(screen.queryByText('Загрузка…')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Войти' })).toBeInTheDocument();
  });
});

describe('App: маршруты мессенджера (FE-205)', () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it('/chat/:id показывает мессенджер и оставляет адрес', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    renderApp(undefined, '/chat/c1');

    expect(await screen.findByText('messenger')).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/chat/c1');
  });

  it('неизвестный адрес после входа ведёт на /', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    renderApp(undefined, '/nope/deep');

    expect(await screen.findByText('messenger')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/));
  });

  it('смена адреса не перемонтирует Messenger', async () => {
    authApi.fetchSession.mockResolvedValue(user);
    mockMessengerMounts.mockClear();
    renderApp(undefined, '/chat/c1');
    expect(await screen.findByText('messenger')).toBeInTheDocument();

    await typist.click(screen.getByRole('link', { name: 'к списку' }));

    expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/);
    expect(mockMessengerMounts).toHaveBeenCalledTimes(1);
  });

  it('anonymous: экран входа показывается на любом адресе', async () => {
    authApi.fetchSession.mockResolvedValue(null);
    renderApp(undefined, '/chat/c1');

    expect(await screen.findByRole('button', { name: 'Войти' })).toBeInTheDocument();
  });
});
