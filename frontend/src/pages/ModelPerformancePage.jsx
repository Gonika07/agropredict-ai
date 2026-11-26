import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, CalendarClock, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import TooltipInfo from '../components/TooltipInfo';

export default function ModelPerformancePage({ refreshTrigger }) {
  const [data, setData] = useState(null);
  const [selectedAlg, setSelectedAlg] = useState('');
  const [zoomStandardCrops, setZoomStandardCrops] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getModelPerformance()
      .then((res) => {
        if (!active) return;
        setData(res);
        setSelectedAlg(res.best_model || res.models?.[0]?.algorithm || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load model metrics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  if (loading) return <LoadingSpinner label="Loading model evaluation diagnostics..." />;
  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const models = data.models || [];
  const activeModelObj = models.find((m) => m.algorithm === selectedAlg) || models[0];
  const comparisonChartData = models.map((m) => ({
    algorithm: m.algorithm.replace(' Regressor', ''),
    mae: m.metrics.mae,
    rmse: m.metrics.rmse,
    r2_pct: Number((m.metrics.r2 * 100).toFixed(2)),
  }));

  const scatterData = zoomStandardCrops
    ? activeModelObj?.diagnostics?.standard_actual_vs_predicted || []
    : activeModelObj?.diagnostics?.actual_vs_predicted || [];

  const residualHistogram = activeModelObj?.diagnostics?.residual_histogram || [];
  const residualStats = activeModelObj?.diagnostics?.residual_stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Model Evaluation &amp; Comparison
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Validation metrics computed on unseen chronological holdout records.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
          <Award className="w-4 h-4 text-emerald-700" />
          Best Model: {data.best_model} (R² = {data.best_model_metrics?.r2?.toFixed(4)})
        </div>
      </div>

      {/* Split & Leakage Summary */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card-surface p-5 flex items-start gap-3">
          <CalendarClock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 space-y-1">
            <div className="font-bold text-slate-900 text-sm">
              {data.split_info?.strategy}
            </div>
            <p>
              Training Window: <strong>{data.split_info?.train_years}</strong> (
              {data.split_info?.train_samples?.toLocaleString()} rows) · Validation Holdout:{' '}
              <strong>{data.split_info?.test_years}</strong> (
              {data.split_info?.test_samples?.toLocaleString()} rows)
            </p>
          </div>
        </div>

        <div className="card-surface p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-600 space-y-1">
            <div className="font-bold text-slate-900 text-sm">
              Anti-Leakage &amp; Pipeline Integrity
            </div>
            <p>
              Excluded leakage columns:{' '}
              <code>
                {data.inspection_report?.excluded_leakage_columns?.join(', ') || 'None'}
              </code>
              . Each saved <code>.joblib</code> bundles identical feature engineering, encoding, and
              scaling.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics Comparison Table */}
      <div className="card-surface overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Validation Metrics Comparison Table
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                <th className="px-6 py-3.5">Algorithm</th>
                <th className="px-6 py-3.5">
                  MAE
                  <TooltipInfo text="Mean Absolute Error: average absolute difference between predicted and actual yield. Lower is better." />
                </th>
                <th className="px-6 py-3.5">
                  MSE
                  <TooltipInfo text="Mean Squared Error: average of squared prediction errors; heavily penalizes large errors. Lower is better." />
                </th>
                <th className="px-6 py-3.5">
                  RMSE
                  <TooltipInfo text="Root Mean Squared Error: square root of MSE in original yield units (t/ha). Lower is better." />
                </th>
                <th className="px-6 py-3.5">
                  R² Score
                  <TooltipInfo text="Coefficient of Determination: proportion of target yield variance explained by the model (1.0 is ideal)." />
                </th>
                <th className="px-6 py-3.5">Non-Coconut R²</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {models.map((m) => {
                const isBest = m.algorithm === data.best_model;
                const nonCocoR2 = m.diagnostics?.non_coconut_metrics?.r2;
                return (
                  <tr
                    key={m.algorithm}
                    className={isBest ? 'bg-emerald-50/50 font-medium' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-6 py-4 flex items-center gap-2 text-slate-900 font-semibold">
                      {m.algorithm}
                      {isBest && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-700 text-white">
                          BEST
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{m.metrics.mae.toFixed(4)}</td>
                    <td className="px-6 py-4 text-slate-700">
                      {m.metrics.mse.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-slate-700">{m.metrics.rmse.toFixed(4)}</td>
                    <td className="px-6 py-4 font-bold text-emerald-800">
                      {m.metrics.r2.toFixed(4)}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {nonCocoR2 !== undefined && nonCocoR2 !== null ? nonCocoR2.toFixed(4) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Comparison Bar Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900">R² Variance Explained (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="algorithm" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} unit="%" />
                <Tooltip formatter={(val) => [`${val}%`, 'Validation R²']} />
                <Bar dataKey="r2_pct" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900">Error Comparison (MAE vs. RMSE)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="algorithm" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="mae" name="MAE" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="rmse" name="RMSE" fill="#064e3b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Diagnostics Selector */}
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Diagnostic Plots: Actual vs. Predicted &amp; Residuals
            </h2>
            <p className="text-xs text-slate-500">
              Residual mean: {residualStats.mean} · Median: {residualStats.median} · IQR:{' '}
              {residualStats.iqr}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {models.map((m) => (
              <button
                key={m.algorithm}
                type="button"
                onClick={() => setSelectedAlg(m.algorithm)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedAlg === m.algorithm
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {m.algorithm}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800">Actual vs. Predicted Yield</h3>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={zoomStandardCrops}
                  onChange={(e) => setZoomStandardCrops(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Zoom Standard Crops (≤400 t/ha)
              </label>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="actual"
                    name="Actual"
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="predicted"
                    name="Predicted"
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload;
                      return (
                        <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-md text-xs">
                          <div className="font-bold text-slate-900">
                            {pt.crop} ({pt.state})
                          </div>
                          <div>Actual: {pt.actual}</div>
                          <div>Predicted: {pt.predicted}</div>
                          <div>Residual: {pt.residual}</div>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={scatterData} fill="#059669" fillOpacity={0.7} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-800">
              Residual Error Distribution (Central 98%)
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={residualHistogram} margin={{ top: 10, right: 16, left: 0, bottom: 25 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="midpoint"
                    tick={{ fontSize: 10, fill: '#475569' }}
                    angle={-25}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <ReferenceLine x={0} stroke="#0f172a" strokeDasharray="3 3" />
                  <Tooltip
                    formatter={(val) => [val, 'Validation Samples']}
                    labelFormatter={(lbl) => `Residual midpoint: ${lbl}`}
                  />
                  <Bar dataKey="count" fill="#0d9488" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
