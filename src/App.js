import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Navigate, Outlet, Route, Routes } from 'react-router';
import './App.css';
import Header from './app/modules/header/Header';
import Login from './app/modules/login/Login';
import Messenger from './app/modules/messenger/Messenger';
import { Button } from './app/modules/ui/button/Button';
import ErrorBoundary from './app/modules/ui/error-boundary/ErrorBoundary';
import { selectActiveChatId } from './app/reducers/activeChatId';
import { checkSession, selectAuthStatus, selectAuthUserId } from './app/reducers/auth';

function App() {
  const dispatch = useDispatch();
  const status = useSelector(selectAuthStatus);
  const userId = useSelector(selectAuthUserId);
  const chatOpen = useSelector(selectActiveChatId) !== null;
  useEffect(() => {
    const request = dispatch(checkSession());
    return () => request.abort();
  }, [dispatch]);

  const handleRetry = () => {
    dispatch(checkSession());
  };

  const renderContent = () => {
    switch (status) {
      case 'authenticated':
        // Один макет на «/» и «/chat/:id»: смена адреса не перемонтирует мессенджер. Остальные адреса ведут на «/».
        return (
          <Routes>
            <Route
              element={(
                <>
                  <Header/>
                  <ErrorBoundary>
                    <Messenger key={userId}/>
                  </ErrorBoundary>
                  <Outlet/>
                </>
              )}
            >
              <Route index element={null}/>
              <Route path="chat/:id" element={null}/>
              <Route path="*" element={<Navigate to="/" replace/>}/>
            </Route>
          </Routes>
        );
      case 'anonymous':
      case 'sessionClosed':
        return (
          <ErrorBoundary>
            <Login/>
          </ErrorBoundary>
        );
      case 'error':
        return (
          <div className="App__status" role="alert">
            <p className="App__message">Не удалось проверить сессию. Проверьте соединение и попробуйте снова.</p>
            <Button className="App__retry" onClick={handleRetry}>Повторить</Button>
          </div>
        );
      default:
        return <p className="App__status" role="status">Загрузка…</p>;
    }
  };

  // Экран мессенджера — сетка App: шапка колонки списка вне границы ошибок, панели Messenger встают в ячейки (FE-D66).
  const classes = ["App", status === "authenticated" && "_messenger", chatOpen && "_chat-open"].filter(Boolean).join(" ");

  return <div className={classes} data-testid="app">{renderContent()}</div>;
}

export default App;
