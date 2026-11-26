import { ShieldAlert } from 'lucide-react';
import Logo from './Logo';

export default function Footer({ onNavigate }) {
  return (
    <footer className="bg-white border-t border-slate-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <Logo />
            <p className="text-sm text-slate-500 mt-2 max-w-md">
              Smart Agriculture Through Machine Learning — B.Tech CSE (AI &amp; Data Science)
              Fundamentals of Machine Learning Project.
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm font-medium text-slate-600">
            <button type="button" onClick={() => onNavigate('dashboard')} className="hover:text-emerald-700">
              Analytics Dashboard
            </button>
            <button type="button" onClick={() => onNavigate('predict')} className="hover:text-emerald-700">
              Predict Yield
            </button>
            <button type="button" onClick={() => onNavigate('performance')} className="hover:text-emerald-700">
              Model Performance
            </button>
            <button type="button" onClick={() => onNavigate('importance')} className="hover:text-emerald-700">
              Feature Importance
            </button>
            <button type="button" onClick={() => onNavigate('history')} className="hover:text-emerald-700">
              Prediction History
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 px-4 py-3 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong>Academic Disclaimer:</strong> AgroPredict AI is an academic machine learning
            prototype. Predictions are estimates based on historical training data and should not be
            treated as guaranteed agricultural outcomes.
          </p>
        </div>
      </div>
    </footer>
  );
}
