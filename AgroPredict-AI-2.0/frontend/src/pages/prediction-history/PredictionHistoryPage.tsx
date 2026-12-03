import { useEffect, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import apiClient from '../../services/api/client';

export function PredictionHistoryPage() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = () => {
    apiClient
      .get('/predictions/history')
      .then((res) => setRecords(res.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id: number) => {
    await apiClient.delete(`/predictions/${id}`);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const exportCsv = () => {
    if (!records.length) return;
    const headers = ['ID', 'Crop', 'State', 'Season', 'Year', 'Area', 'Predicted Yield', 'Est Production', 'Model'];
    const rows = records.map((r) => [
      r.id, r.crop, r.state, r.season, r.year, r.area, r.predicted_yield, r.estimated_production, r.model_used,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agropredict_history.csv';
    a.click();
  };

  if (loading) return <div className="text-slate-500">Loading prediction history...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-forest-950">Prediction History</h1>
          <p className="text-slate-600 text-sm">Your saved crop yield predictions.</p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 overflow-x-auto">
        {records.length === 0 ? (
          <p className="text-slate-500 text-sm">No prediction records found.</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-stone-200">
              <tr>
                <th className="py-2.5 pr-4">Crop</th>
                <th className="py-2.5 pr-4">State</th>
                <th className="py-2.5 pr-4">Season</th>
                <th className="py-2.5 pr-4">Year</th>
                <th className="py-2.5 pr-4">Area (ha)</th>
                <th className="py-2.5 pr-4">Yield (t/ha)</th>
                <th className="py-2.5 pr-4">Production (t)</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-4 font-medium">{r.crop}</td>
                  <td className="py-2.5 pr-4">{r.state}</td>
                  <td className="py-2.5 pr-4">{r.season}</td>
                  <td className="py-2.5 pr-4">{r.year}</td>
                  <td className="py-2.5 pr-4">{r.area}</td>
                  <td className="py-2.5 pr-4 text-emerald-700 font-semibold">{r.predicted_yield.toFixed(2)}</td>
                  <td className="py-2.5 pr-4">{r.estimated_production.toFixed(2)}</td>
                  <td className="py-2.5">
                    <button
                      onClick={() => handleDelete(r.id)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
