import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { RefreshProvider } from './context/RefreshContext';
import { ConsolidationPage } from './pages/ConsolidationPage';
import { EmailPage } from './pages/EmailPage';
import { OverviewPage } from './pages/OverviewPage';
import { PoTrackingPage } from './pages/PoTrackingPage';
import { PrToPoPage } from './pages/PrToPoPage';
import { ToDoPage } from './pages/ToDoPage';

export function App() {
  return (
    <BrowserRouter>
      <RefreshProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/overview" element={<OverviewPage />} />
            <Route path="/todo" element={<ToDoPage />} />
            <Route path="/pr-to-po" element={<PrToPoPage />} />
            <Route path="/po-tracking" element={<PoTrackingPage />} />
            <Route path="/consolidation" element={<ConsolidationPage />} />
            <Route path="/email" element={<EmailPage />} />
            <Route path="*" element={<Navigate to="/overview" replace />} />
          </Routes>
        </Layout>
      </RefreshProvider>
    </BrowserRouter>
  );
}

export default App;
