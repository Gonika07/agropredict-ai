import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import apiClient from '../../services/api/client';

export function ModelPerformancePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/models/performance')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-500">Loading model metrics...</div>;

  const results = data?.evaluation_results || [];
  const chartData = results.map((r: any) => ({
    name: r.algorithm,
    val_rmse: r.validation.rmse,
    test_rmse: r.test.rmse,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Model Performance & Evaluation</h1>
        <p className="text-slate-600 text-sm">
          Best Validated Model: <span className="font-semibold text-emerald-700">{data?.best_algorithm}</span>
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 overflow-x-auto">
        <h2 className="font-semibold text-lg text-forest-950 mb-4">Held-Out Test Set Metrics</h2>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-stone-200">
            <tr>
              <th className="py-2.5 pr-4">Algorithm</th>
              <th className="py-2.5 pr-4">MAE</th>
              <th className="py-2.5 pr-4">MSE</th>
              <th className="py-2.5 pr-4">RMSE</th>
              <th className="py-2.5">R² Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {results.map((r: any) => (
              <tr key={r.algorithm}>
                <td className="py-2.5 pr-4 font-medium">{r.algorithm}</td>
                <td className="py-2.5 pr-4">{r.test.mae}</td>
                <td className="py-2.5 pr-4">{r.test.mse}</td>
                <td className="py-2.5 pr-4">{r.test.rmse}</td>
                <td className="py-2.5 font-semibold text-emerald-700">{r.test.r2}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
        <h2 className="font-semibold text-lg text-forest-950 mb-4">RMSE Comparison (Lower is Better)</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="val_rmse" name="Validation RMSE" fill="#16a34a" />
              <Bar dataKey="test_rmse" name="Test RMSE" fill="#14532d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
