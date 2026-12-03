import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import apiClient from '../../services/api/client';

export function DiseaseDetectionPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setError('');
    setSubmitting(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await apiClient.post('/disease-detection/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Disease detection failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Plant Disease Detection</h1>
        <p className="text-slate-600 text-sm">
          Upload a leaf image for preliminary computer vision analysis. Always confirm diagnoses with an agricultural expert.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-xl p-8 cursor-pointer hover:border-emerald-500">
          <Upload className="w-8 h-8 text-emerald-600 mb-2" />
          <span className="text-sm text-slate-600">Click to select a leaf image (.jpg, .png, .webp, max 5 MB)</span>
          <input type="file" accept=".jpg,.jpeg,.png,.webp" onChange={handleFileChange} className="hidden" />
        </label>

        {preview && (
          <img src={preview} alt="Leaf preview" className="max-h-64 rounded-xl mx-auto border border-stone-200" />
        )}

        {error && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!file || submitting}
          className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          {submitting ? 'Analyzing...' : 'Analyze Leaf Image'}
        </button>
      </form>
    </div>
  );
}
