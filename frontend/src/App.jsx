import { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DatasetUploadModal from './components/DatasetUploadModal';
import LandingPage from './pages/LandingPage';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import PredictionPage from './pages/PredictionPage';
import ModelPerformancePage from './pages/ModelPerformancePage';
import FeatureImportancePage from './pages/FeatureImportancePage';
import PredictionHistoryPage from './pages/PredictionHistoryPage';

export default function App() {
  const [activePage, setActivePage] = useState('landing');
  const [stats, setStats] = useState(null);
  const [apiOnline, setApiOnline] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const loadStatsAndHealth = useCallback(() => {
    api
      .getHealth()
      .then((h) => setApiOnline(Boolean(h?.status === 'healthy' && h?.models_ready)))
      .catch(() => setApiOnline(false));

    api
      .getDashboardStats()
      .then((s) => setStats(s))
      .catch(() => setStats(null));
  }, []);

  useEffect(() => {
    loadStatsAndHealth();
  }, [loadStatsAndHealth, refreshTrigger]);

  const handleNavigate = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDataUpdated = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        onOpenUpload={() => setUploadOpen(true)}
        apiOnline={apiOnline}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activePage === 'landing' && (
          <LandingPage onNavigate={handleNavigate} stats={stats} />
        )}
        {activePage === 'dashboard' && (
          <AnalyticsDashboard
            stats={stats}
            refreshTrigger={refreshTrigger}
            onOpenUpload={() => setUploadOpen(true)}
          />
        )}
        {activePage === 'predict' && (
          <PredictionPage
            refreshTrigger={refreshTrigger}
            onPredictionCreated={handleDataUpdated}
          />
        )}
        {activePage === 'performance' && (
          <ModelPerformancePage refreshTrigger={refreshTrigger} />
        )}
        {activePage === 'importance' && (
          <FeatureImportancePage refreshTrigger={refreshTrigger} />
        )}
        {activePage === 'history' && (
          <PredictionHistoryPage refreshTrigger={refreshTrigger} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      <DatasetUploadModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onDatasetUpdated={handleDataUpdated}
      />
    </div>
  );
}
