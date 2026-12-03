import React, { useEffect, useState } from 'react';
import { Sprout } from 'lucide-react';
import apiClient from '../../services/api/client';

export function YieldPredictionPage() {
  const [states, setStates] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);
  const [seasons, setSeasons] = useState<string[]>([]);

  const [form, setForm] = useState({
    state: 'Madhya Pradesh',
    crop: 'Rice',
    season: 'Kharif',
    year: 2024,
    area: 100,
    annual_rainfall: 1100,
    fertilizer: 15000,
    pesticide: 300,
  });

  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiClient
      .get('/models/registry')
      .then((res) => {
        const model = res.data.models?.[0];
        if (model?.allowed_values) {
          setStates(model.allowed_values.State || []);
          setCrops(model.allowed_values.Crop || []);
          setSeasons(model.allowed_values.Season || []);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiClient.post('/predictions/yield', form);
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Prediction failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Crop Yield Prediction</h1>
        <p className="text-slate-600 text-sm">
          Predict crop yield (tonnes/hectare) and estimated total production using our trained ML pipeline.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
        {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
            <select
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            >
              {(states.length ? states : [form.state]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Crop</label>
            <select
              value={form.crop}
              onChange={(e) => setForm({ ...form, crop: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            >
              {(crops.length ? crops : [form.crop]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Season</label>
            <select
              value={form.season}
              onChange={(e) => setForm({ ...form, season: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            >
              {(seasons.length ? seasons : [form.season]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
            <input
              type="number"
              value={form.year}
              onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Cultivated Area (hectares)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Annual Rainfall (mm)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.annual_rainfall}
              onChange={(e) => setForm({ ...form, annual_rainfall: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Fertilizer Usage (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.fertilizer}
              onChange={(e) => setForm({ ...form, fertilizer: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Pesticide Usage (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={form.pesticide}
              onChange={(e) => setForm({ ...form, pesticide: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-stone-300"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          <Sprout className="w-4 h-4" />
          {submitting ? 'Predicting...' : 'Predict Yield'}
        </button>
      </form>

      {result && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 space-y-2">
          <h2 className="font-bold text-lg text-forest-950">Prediction Result</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <div className="text-xs text-slate-600">Predicted Yield</div>
              <div className="text-2xl font-bold text-emerald-700">{result.predicted_yield.toFixed(2)} t/ha</div>
            </div>
            <div>
              <div className="text-xs text-slate-600">Estimated Production</div>
              <div className="text-2xl font-bold text-forest-950">{result.estimated_production.toFixed(2)} tonnes</div>
            </div>
            <div>
              <div className="text-xs text-slate-600">Model Used</div>
              <div className="text-sm font-semibold text-slate-800 mt-1">{result.model_used} (v{result.model_version})</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
