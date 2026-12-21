import { Navigate, Route, Routes } from 'react-router-dom';
import { pages, defaultPath } from './pages';
import AppShell from './layout/AppShell';

export default function App() {
  const reviewRoute = (window as Window & { __PROTOTYPE_REVIEW_ROUTE__?: string })
    .__PROTOTYPE_REVIEW_ROUTE__;
  return (
    <AppShell>
      <Routes location={reviewRoute}>
        {pages.map(({ id, path, component: Page }) => (
          <Route key={id} path={path} element={<Page />} />
        ))}
        <Route path="/tasks" element={<Navigate to="/agent?panel=tasks" replace />} />
        <Route path="/agents" element={<Navigate to="/agent?panel=config" replace />} />
        <Route path="*" element={<Navigate to={defaultPath} replace />} />
      </Routes>
    </AppShell>
  );
}
