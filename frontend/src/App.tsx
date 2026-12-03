import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LandingPage } from './pages/landing/LandingPage';
import { LoginPage } from './pages/authentication/LoginPage';
import { RegisterPage } from './pages/authentication/RegisterPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { YieldPredictionPage } from './pages/yield-prediction/YieldPredictionPage';
import { ModelPerformancePage } from './pages/model-performance/ModelPerformancePage';
import { FeatureImportancePage } from './pages/feature-importance/FeatureImportancePage';
import { PredictionHistoryPage } from './pages/prediction-history/PredictionHistoryPage';
import { WeatherPage } from './pages/weather/WeatherPage';
import { MarketPage } from './pages/market/MarketPage';
import { ChatbotPage } from './pages/chatbot/ChatbotPage';
import { DiseaseDetectionPage } from './pages/disease-detection/DiseaseDetectionPage';
import { AdminPage } from './pages/admin/AdminPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ComingSoon({ title }: { title: string }) {
  return (
    <div className="bg-white p-8 rounded-2xl border border-stone-200 shadow-sm">
      <h1 className="text-2xl font-bold text-forest-950">{title}</h1>
      <p className="text-slate-600 mt-2 text-sm">This module is scheduled for Phase 5/6 implementation.</p>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/yield-prediction" element={<YieldPredictionPage />} />
            <Route path="/model-performance" element={<ModelPerformancePage />} />
            <Route path="/feature-importance" element={<FeatureImportancePage />} />
            <Route path="/history" element={<PredictionHistoryPage />} />
            <Route path="/crop-recommendation" element={<ComingSoon title="Crop Recommendation Engine" />} />
            <Route path="/disease-detection" element={<DiseaseDetectionPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/market" element={<MarketPage />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
