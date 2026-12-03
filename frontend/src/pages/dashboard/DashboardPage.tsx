import { useEffect, useState } from 'react';
import { BarChart3, Database, Sprout, TrendingUp } from 'lucide-react';
import apiClient from '../../services/api/client';

interface DashboardStats {
  total_predictions: number;
  average_predicted_yield: number;
  active_model: string;
  dataset_records: number;
}

interface RecentPrediction {
  id: number;
  crop: string;
  state: string;
  season: string;
  year: number;
  predicted_yield: number;
  estimated_production: number;
  created_at: string;
}

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recent, setRecent] = useState<RecentPrediction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiClient.get('/dashboard/stats'),
      apiClient.get('/dashboard/analytics'),
    ])
      .then(([sRes, aRes]) => {
        setStats(sRes.data);
        setRecent(aRes.data.recent_predictions || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="text-slate-500">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Agricultural Intelligence Dashboard</h1>
        <p className="text-slate-600 text-sm">Real-time overview of your predictions and active ML models.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Total Predictions</span>
            <Sprout className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-forest-950 mt-2">{stats?.total_predictions ?? 0}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Avg Predicted Yield</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-forest-950 mt-2">
            {stats?.average_predicted_yield?.toFixed(2) ?? '0.00'} t/ha
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Active ML Model</span>
            <BarChart3 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg font-bold text-forest-950 mt-2 truncate">
            {stats?.active_model ?? 'N/A'}
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Dataset Records</span>
            <Database className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-forest-950 mt-2">
            {stats?.dataset_records?.toLocaleString() ?? 0}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
        <h2 className="font-semibold text-lg text-forest-950 mb-4">Recent Yield Predictions</h2>
        {recent.length === 0 ? (
          <p className="text-slate-500 text-sm">No predictions yet. Run a crop yield prediction to see results here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-stone-200">
                <tr>
                  <th className="py-2.5 pr-4">Crop</th>
                  <th className="py-2.5 pr-4">State</th>
                  <th className="py-2.5 pr-4">Season</th>
                  <th className="py-2.5 pr-4">Year</th>
                  <th className="py-2.5 pr-4">Predicted Yield (t/ha)</th>
                  <th className="py-2.5">Est. Production (t)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-medium">{r.crop}</td>
                    <td className="py-2.5 pr-4">{r.state}</td>
                    <td className="py-2.5 pr-4">{r.season}</td>
                    <td className="py-2.5 pr-4">{r.year}</td>
                    <td className="py-2.5 pr-4 text-emerald-700 font-semibold">{r.predicted_yield.toFixed(2)}</td>
                    <td className="py-2.5">{r.estimated_production.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
