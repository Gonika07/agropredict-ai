import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  History,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

export default function PredictionHistoryPage({ refreshTrigger }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [cropFilter, setCropFilter] = useState('All');
  const [modelFilter, setModelFilter] = useState('All');
  const [sortBy, setSortBy] = useState('timestamp');
  const [sortDir, setSortDir] = useState('desc');

  const fetchHistory = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .getHistory({
        q: search,
        state: stateFilter,
        crop: cropFilter,
        model_used: modelFilter,
        sort_by: sortBy,
        sort_dir: sortDir,
      })
      .then((res) => setRecords(res))
      .catch((err) => setError(err.message || 'Failed to load prediction history.'))
      .finally(() => setLoading(false));
  }, [search, stateFilter, cropFilter, modelFilter, sortBy, sortDir]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory, refreshTrigger]);

  const filterLists = useMemo(() => {
    const states = Array.from(new Set(records.map((r) => r.state))).sort();
    const crops = Array.from(new Set(records.map((r) => r.crop))).sort();
    const models = Array.from(new Set(records.map((r) => r.model_used))).sort();
    return { states, crops, models };
  }, [records]);

  const toggleSort = (column) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteHistory(id);
      setRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete record.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Prediction History</h1>
          <p className="text-sm text-slate-500 mt-1">
            Persistent SQLite archive of all generated yield predictions and input snapshots.
          </p>
        </div>

        <a
          href={api.getHistoryExportUrl({
            q: search,
            state: stateFilter,
            crop: cropFilter,
            model_used: modelFilter,
          })}
          download
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          Export History to CSV
        </a>
      </div>

      {/* Search & Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search state, crop, season, model..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={stateFilter}
          onChange={(e) => setStateFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
        >
          <option value="All">All States</option>
          {filterLists.states.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
        >
          <option value="All">All Crops</option>
          {filterLists.crops.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800"
        >
          <option value="All">All ML Models</option>
          {filterLists.models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading SQLite prediction records..." />
      ) : records.length === 0 ? (
        <div className="card-surface p-12 text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
            <History className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">No Prediction Records Found</h3>
          <p className="text-xs text-slate-500">
            Generate a crop yield prediction on the Predict Yield page to see it saved here.
          </p>
        </div>
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-emerald-700"
                    >
                      ID <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('timestamp')}
                      className="inline-flex items-center gap-1 hover:text-emerald-700"
                    >
                      Timestamp <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('state')}
                      className="inline-flex items-center gap-1 hover:text-emerald-700"
                    >
                      State / Crop <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Season / Year</th>
                  <th className="px-4 py-3.5">Input Parameters</th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('predicted_yield')}
                      className="inline-flex items-center gap-1 hover:text-emerald-700"
                    >
                      Predicted Yield <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => toggleSort('estimated_production')}
                      className="inline-flex items-center gap-1 hover:text-emerald-700"
                    >
                      Est. Production <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Model</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">#{rec.id}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {new Date(rec.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{rec.crop}</div>
                      <div className="text-xs text-slate-500">{rec.state}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {rec.season} · {rec.year}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs">
                      <div className="flex flex-wrap gap-1">
                        <span>Area: {Number(rec.input_parameters?.Area || 0).toLocaleString()} ha</span>
                        <span>· Rain: {rec.input_parameters?.Annual_Rainfall} mm</span>
                        <span>· Fert: {Number(rec.input_parameters?.Fertilizer || 0).toLocaleString()} t</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-emerald-800 whitespace-nowrap">
                      {rec.predicted_yield.toLocaleString(undefined, { maximumFractionDigits: 3 })}
                      <span className="block text-[11px] font-normal text-slate-500">
                        {rec.crop.toLowerCase() === 'coconut' ? 'nuts/ha' : 'tonnes/ha'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800 whitespace-nowrap">
                      {rec.estimated_production.toLocaleString(undefined, {
                        maximumFractionDigits: 1,
                      })}
                      <span className="block text-[11px] font-normal text-slate-500">
                        {rec.crop.toLowerCase() === 'coconut' ? 'nuts' : 'tonnes'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium whitespace-nowrap">
                        {rec.model_used}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(rec.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete prediction record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
