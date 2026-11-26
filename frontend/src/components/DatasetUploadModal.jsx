import { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Loader2, RefreshCw, Upload, X } from 'lucide-react';
import { api } from '../services/api';

export default function DatasetUploadModal({ isOpen, onClose, onDatasetUpdated }) {
  const [file, setFile] = useState(null);
  const [retrain, setRetrain] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a CSV file first.');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.uploadDataset(file, retrain);
      setResult(res);
      if (onDatasetUpdated) onDatasetUpdated();
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetrainDefault = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.retrainModels(false);
      setResult({
        status: 'retrained',
        training_summary: {
          best_model: res.best_model,
          best_model_metrics: res.best_model_metrics,
        },
        inspection_report: {
          cleaned_rows: res.dataset_records,
          source: res.dataset_source,
        },
      });
      if (onDatasetUpdated) onDatasetUpdated();
    } catch (err) {
      setError(err.message || 'Retraining failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-5">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Dataset Management &amp; Training</h3>
            <p className="text-xs text-slate-500 mt-1">
              Upload a custom CSV to <code className="bg-slate-100 px-1 rounded">data/raw/</code> or
              retrain on the Hugging Face dataset.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleUpload} className="space-y-4">
          <label className="block border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50/50">
            <FileSpreadsheet className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <span className="text-sm font-medium text-slate-700 block">
              {file ? file.name : 'Choose an Indian Crop Yield CSV file'}
            </span>
            <span className="text-xs text-slate-500 mt-1 block">
              Requires target column <code>Yield</code>; supports State, Crop, Season, Year, Area,
              Rainfall, Fertilizer, Pesticide, plus optional Soil/Temperature columns.
            </span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={retrain}
              onChange={(e) => setRetrain(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            Automatically retrain all 3 ML models after upload
          </label>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {result && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Pipeline updated successfully
              </div>
              <p>Records: {result.inspection_report?.cleaned_rows?.toLocaleString()}</p>
              {result.training_summary && (
                <p>
                  Best Model: <strong>{result.training_summary.best_model}</strong> (R² ={' '}
                  {result.training_summary.best_model_metrics?.r2})
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleRetrainDefault}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Retrain on Default Parquet
            </button>

            <button
              type="submit"
              disabled={loading || !file}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Upload &amp; Process
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
