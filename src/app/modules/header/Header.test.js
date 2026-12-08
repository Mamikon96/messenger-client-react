import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Header from './Header';
import { rootReducer } from '../../store';
import { checkSession } from '../../reducers/auth';

vi.mock('../../services/authApi');

const user = { id: '1', login: 'ann', firstName: 'Ann', lastName: '', name: 'Ann', avatarUrl: '' };

describe('Header', () => {
  it('в шапке колонки списка — меню пользователя и название «Messenger»', () => {
    const store = configureStore({ reducer: rootReducer });
    store.dispatch(checkSession.fulfilled(user, 'req'));
    render(
      <Provider store={store}>
        <Header />
      </Provider>
    );

    expect(screen.getByRole('button', { name: 'Ann' })).toBeInTheDocument();
    expect(screen.getByText('Messenger')).toBeInTheDocument();
  });
});
