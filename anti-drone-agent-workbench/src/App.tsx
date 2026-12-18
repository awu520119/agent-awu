import { Navigate, Route, Routes } from 'react-router-dom';
import { defaultPath, pages } from './pages';

export default function App() {
  return (
    <Routes>
      {pages.map(({ id, path, component: Page }) => (
        <Route key={id} path={path} element={<Page />} />
      ))}
      <Route path="*" element={<Navigate to={defaultPath} replace />} />
    </Routes>
  );
}
