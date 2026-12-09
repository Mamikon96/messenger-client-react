import { useLocation } from 'react-router';

// Показывает текущий адрес роутера: тесты проверяют по нему навигацию.
export const LocationProbe = () => {
  const { pathname } = useLocation();
  return <span data-testid="location">{pathname}</span>;
};
