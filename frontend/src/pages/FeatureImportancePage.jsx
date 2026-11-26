import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Info, Layers, SlidersHorizontal } from 'lucide-react';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FeatureImportancePage({ refreshTrigger }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getFeatureImportance()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load feature importance.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  if (loading) return <LoadingSpinner label="Computing Random Forest feature importances..." />;
  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const grouped = data.grouped_importance || [];
  const topEncoded = data.top_encoded_features || [];
  const permutation = data.permutation_importance || [];
  const missingOptional = data.missing_optional_features || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Feature Importance &amp; Explainability
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Predictive contribution breakdown from the trained{' '}
          <strong>{data.model}</strong> and validation permutation analysis.
        </p>
      </div>

      {/* Causal vs Predictive Disclaimer */}
      <div className="rounded-2xl bg-amber-50/80 border border-amber-200 px-5 py-4 flex items-start gap-3 text-xs text-amber-950">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-sm">Predictive Contribution vs. Causal Influence</div>
          <p className="leading-relaxed">{data.disclaimer}</p>
        </div>
      </div>

      {missingOptional.length > 0 && (
        <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
          <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            Only features actually present in the trained model are displayed below (
            <code>{data.active_features?.join(', ')}</code>). Soil nutrient &amp; temperature fields (
            <code>{missingOptional.join(', ')}</code>) were not available in this dataset and are
            not shown.
          </div>
        </div>
      )}

      {/* Horizontal Bar Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-emerald-700" />
            <h2 className="text-base font-bold text-slate-900">
              Grouped Feature Importance (Random Forest Gini %)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Aggregated impurity reduction across categorical groups and engineered numeric features
          </p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={grouped}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={135}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip formatter={(val) => [`${val}%`, 'Predictive Share']} />
                <Bar dataKey="importance_pct" fill="#059669" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-700" />
            <h2 className="text-base font-bold text-slate-900">
              Validation Permutation Importance (R² Drop)
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Model-agnostic drop in validation R² when each raw input column is randomly shuffled
          </p>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={permutation}
                layout="vertical"
                margin={{ top: 5, right: 24, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={115}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(val) => [Number(val).toFixed(4), 'Mean R² Drop']}
                />
                <Bar dataKey="importance_mean" fill="#065f46" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Individual Encoded Features */}
      <div className="card-surface p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          Top 15 Individual Encoded &amp; Engineered Features
        </h2>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topEncoded}
              layout="vertical"
              margin={{ top: 5, right: 24, left: 40, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis
                type="category"
                dataKey="feature"
                width={150}
                tick={{ fontSize: 11, fill: '#334155' }}
              />
              <Tooltip formatter={(val) => [`${val}%`, 'Importance']} />
              <Bar dataKey="importance_pct" fill="#0d9488" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interpretive Factor Cards */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">
          Agronomic Feature Contribution Breakdown
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {grouped.map((item) => (
            <div key={item.feature} className="card-surface p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{item.feature}</h3>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {item.importance_pct}%
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
