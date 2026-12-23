import { useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
import { Layout } from './components/Layout';
import { RefreshProvider } from './context/RefreshContext';
import { ConsolidationPage } from './pages/ConsolidationPage';
import { EmailPage } from './pages/EmailPage';
import { OverviewPage } from './pages/OverviewPage';
import { PoTrackingPage } from './pages/PoTrackingPage';
import { PrToPoPage } from './pages/PrToPoPage';
import { ToDoPage } from './pages/ToDoPage';

// Pages read URL filters when they mount, so remount them on every navigation.
// Pages sync their own filters with `replace`, which must not remount.
function PageRoutes() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const [pageKey, setPageKey] = useState(location.key);
  if (navigationType !== 'REPLACE' && pageKey !== location.key) {
    setPageKey(location.key);
  }

  return (
    <Routes key={pageKey}>
      <Route path="/" element={<OverviewPage />} />
      <Route path="/overview" element={<OverviewPage />} />
      <Route path="/todo" element={<ToDoPage />} />
      <Route path="/pr-to-po" element={<PrToPoPage />} />
      <Route path="/po-tracking" element={<PoTrackingPage />} />
      <Route path="/consolidation" element={<ConsolidationPage />} />
      <Route path="/email" element={<EmailPage />} />
      <Route path="*" element={<Navigate to="/overview" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <RefreshProvider>
        <Layout>
          <PageRoutes />
        </Layout>
      </RefreshProvider>
    </BrowserRouter>
  );
}

export default App;
