import React, { useState } from 'react';
import apiClient from '../../services/api/client';

export function MarketPage() {
  const [commodity, setCommodity] = useState('Rice');
  const [records, setRecords] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.get('/market/prices', { params: { commodity } });
      setRecords(res.data.records || []);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Market service unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Agricultural Market Intelligence</h1>
        <p className="text-slate-600 text-sm">Crop-wise mandi prices in INR from AGMARKNET / data.gov.in.</p>
      </div>

      <form onSubmit={fetchPrices} className="flex gap-3">
        <input
          type="text"
          value={commodity}
          onChange={(e) => setCommodity(e.target.value)}
          placeholder="Commodity (e.g., Rice, Wheat, Cotton)"
          className="flex-1 px-4 py-2.5 rounded-lg border border-stone-300 bg-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          {loading ? 'Fetching...' : 'Fetch Prices'}
        </button>
      </form>

      {error && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          {error}
        </div>
      )}

      {records.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-stone-200">
              <tr>
                <th className="py-2 pr-4">Market</th>
                <th className="py-2 pr-4">State</th>
                <th className="py-2 pr-4">Min (INR)</th>
                <th className="py-2 pr-4">Max (INR)</th>
                <th className="py-2">Modal (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {records.map((r, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-4 font-medium">{r.market}</td>
                  <td className="py-2 pr-4">{r.state}</td>
                  <td className="py-2 pr-4">₹{r.min_price}</td>
                  <td className="py-2 pr-4">₹{r.max_price}</td>
                  <td className="py-2 font-semibold text-emerald-700">₹{r.modal_price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
