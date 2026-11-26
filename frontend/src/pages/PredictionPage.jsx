import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Download,
  Info,
  Loader2,
  Sparkles,
  Sprout,
} from 'lucide-react';
import { api } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const SAMPLE_PRESETS = [
  {
    label: 'Rice · Punjab (Kharif)',
    values: {
      State: 'Punjab',
      Crop: 'Rice',
      Season: 'Kharif',
      Year: 2024,
      Area: 3100000,
      Annual_Rainfall: 620,
      Fertilizer: 460000000,
      Pesticide: 850000,
    },
  },
  {
    label: 'Wheat · Uttar Pradesh (Rabi)',
    values: {
      State: 'Uttar Pradesh',
      Crop: 'Wheat',
      Season: 'Rabi',
      Year: 2024,
      Area: 9700000,
      Annual_Rainfall: 880,
      Fertilizer: 1450000000,
      Pesticide: 2500000,
    },
  },
  {
    label: 'Sugarcane · Maharashtra (Whole Year)',
    values: {
      State: 'Maharashtra',
      Crop: 'Sugarcane',
      Season: 'Whole Year',
      Year: 2024,
      Area: 1150000,
      Annual_Rainfall: 1150,
      Fertilizer: 175000000,
      Pesticide: 310000,
    },
  },
];

const FIELD_META = {
  State: { label: 'Indian State / UT', helper: 'Select cultivation state or union territory' },
  Crop: { label: 'Crop Type', helper: 'Crop variety present in the trained model' },
  Season: { label: 'Agricultural Season', helper: 'Sowing/harvesting season window' },
  Year: { label: 'Agricultural Year', helper: 'Crop harvest year (e.g., 2000–2026)' },
  Area: { label: 'Cultivated Area (hectares)', helper: 'Total land area under cultivation' },
  Annual_Rainfall: { label: 'Annual Rainfall (mm)', helper: 'Total annual precipitation in mm' },
  Fertilizer: { label: 'Fertilizer Usage (tonnes)', helper: 'Total fertilizer applied across area' },
  Pesticide: { label: 'Pesticide Usage (tonnes)', helper: 'Total pesticide applied across area' },
  Temperature: { label: 'Average Temperature (°C)', helper: 'Mean growing season temperature' },
  Soil_pH: { label: 'Soil pH', helper: 'Soil acidity/alkalinity (0–14)' },
  Nitrogen: { label: 'Nitrogen (N)', helper: 'Soil nitrogen level' },
  Phosphorus: { label: 'Phosphorus (P)', helper: 'Soil phosphorus level' },
  Potassium: { label: 'Potassium (K)', helper: 'Soil potassium level' },
};

const FIELD_TO_API_KEY = {
  State: 'state',
  Crop: 'crop',
  Season: 'season',
  Year: 'year',
  Area: 'area',
  Annual_Rainfall: 'annual_rainfall',
  Fertilizer: 'fertilizer',
  Pesticide: 'pesticide',
  Temperature: 'temperature',
  Soil_pH: 'soil_ph',
  Nitrogen: 'nitrogen',
  Phosphorus: 'phosphorus',
  Potassium: 'potassium',
};

export default function PredictionPage({ refreshTrigger, onPredictionCreated }) {
  const [schemaData, setSchemaData] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [selectedModel, setSelectedModel] = useState('');
  const [loadingSchema, setLoadingSchema] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState('');
  const [prediction, setPrediction] = useState(null);

  useEffect(() => {
    let active = true;
    setLoadingSchema(true);
    api
      .getModelPerformance()
      .then((res) => {
        if (!active) return;
        setSchemaData(res);
        setSelectedModel(res.best_model);
        const initial = {};
        (res.feature_schema || []).forEach((field) => {
          if (field.type === 'categorical') {
            if (field.name === 'State' && field.options.includes('Punjab')) {
              initial[field.name] = 'Punjab';
            } else if (field.name === 'Crop' && field.options.includes('Rice')) {
              initial[field.name] = 'Rice';
            } else if (field.name === 'Season' && field.options.includes('Kharif')) {
              initial[field.name] = 'Kharif';
            } else {
              initial[field.name] = field.default;
            }
          } else {
            initial[field.name] = field.name === 'Year' ? 2024 : field.median;
          }
        });
        setFormValues(initial);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load trained model schema.');
      })
      .finally(() => {
        if (active) setLoadingSchema(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger]);

  const applySample = (preset) => {
    const next = { ...formValues };
    Object.entries(preset.values).forEach(([k, v]) => {
      if (k in next) next[k] = v;
    });
    setFormValues(next);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!schemaData) return;

    const payload = { model_name: selectedModel || schemaData.best_model };
    for (const field of schemaData.feature_schema) {
      const apiKey = FIELD_TO_API_KEY[field.name];
      const rawVal = formValues[field.name];
      if (field.type === 'categorical') {
        if (!rawVal || String(rawVal).trim() === '') {
          setError(`Please select a value for ${field.name}.`);
          return;
        }
        payload[apiKey] = String(rawVal);
      } else {
        const num = Number(rawVal);
        if (Number.isNaN(num)) {
          setError(`Please enter a valid numeric value for ${field.name}.`);
          return;
        }
        if (field.name === 'Area' && num <= 0) {
          setError('Cultivated Area must be greater than 0 hectares.');
          return;
        }
        if (num < 0) {
          setError(`${field.name} cannot be negative.`);
          return;
        }
        payload[apiKey] = field.is_integer ? Math.round(num) : num;
      }
    }

    setPredicting(true);
    setError('');
    try {
      const res = await api.predictYield(payload);
      setPrediction(res);
      if (onPredictionCreated) onPredictionCreated();
    } catch (err) {
      setError(err.message || 'Prediction request failed.');
    } finally {
      setPredicting(false);
    }
  };

  const downloadReport = () => {
    if (!prediction) return;
    const lines = [
      'AGROPREDICT AI — CROP YIELD PREDICTION REPORT',
      '==============================================',
      `Prediction ID        : #${prediction.prediction_id}`,
      `Timestamp (UTC)      : ${prediction.timestamp}`,
      `ML Model Used        : ${prediction.model_used}`,
      `State                : ${prediction.state}`,
      `Crop                 : ${prediction.crop}`,
      `Season               : ${prediction.season}`,
      `Agricultural Year    : ${prediction.year}`,
      `Cultivated Area      : ${prediction.area.toLocaleString()} hectares`,
      '----------------------------------------------',
      `Predicted Yield      : ${prediction.predicted_yield} ${prediction.yield_unit}`,
      `Estimated Production : ${prediction.estimated_production.toLocaleString()} ${prediction.production_unit}`,
      '----------------------------------------------',
      'Input Parameters:',
      JSON.stringify(prediction.input_parameters, null, 2),
      '',
      `Disclaimer: ${prediction.disclaimer}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agropredict_report_${prediction.prediction_id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loadingSchema) {
    return <LoadingSpinner label="Loading trained model pipeline schema..." />;
  }

  const featureSchema = schemaData?.feature_schema || [];
  const missingOptional = schemaData?.missing_optional_features || [];
  const availableModels = (schemaData?.models || []).map((m) => m.algorithm);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Crop Yield Prediction Engine
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Runs inference through the serialized preprocessing pipeline &amp; trained ML regressor
            and logs the result to SQLite.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applySample(preset)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {missingOptional.length > 0 && (
        <div className="rounded-xl bg-slate-100 border border-slate-200 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700">
          <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <strong>Active Schema Notice:</strong> The form only requests the{' '}
            <strong>{featureSchema.length}</strong> features present in the current trained model (
            <code>{schemaData?.active_features?.join(', ')}</code>). Optional environmental/soil
            variables (<code>{missingOptional.join(', ')}</code>) are excluded rather than fabricated
            and become available automatically if you upload an enriched CSV dataset.
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 card-surface p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Agricultural &amp; Climatic Inputs</h2>
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-700" />
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {availableModels.map((alg) => (
                  <option key={alg} value={alg}>
                    {alg} {alg === schemaData?.best_model ? '(Recommended)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {featureSchema.map((field) => {
              const meta = FIELD_META[field.name] || { label: field.name, helper: '' };
              return (
                <div key={field.name}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {meta.label}
                  </label>
                  {field.type === 'categorical' ? (
                    <select
                      value={formValues[field.name] ?? ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="number"
                      step={field.is_integer ? '1' : 'any'}
                      min={field.name === 'Area' ? '0.01' : '0'}
                      value={formValues[field.name] ?? ''}
                      onChange={(e) =>
                        setFormValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      required
                    />
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">
                    {meta.helper}
                    {field.type === 'numeric' &&
                      ` (Dataset range: ${field.min.toLocaleString()}–${field.max.toLocaleString()})`}
                  </p>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={predicting}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-forest-800 to-emerald-600 hover:from-forest-900 hover:to-emerald-700 text-white font-bold text-sm shadow-md transition-all disabled:opacity-60"
          >
            {predicting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Running ML Pipeline Inference...
              </>
            ) : (
              <>
                <Sprout className="w-4 h-4" />
                Predict Crop Yield
              </>
            )}
          </button>
        </form>

        {/* Prediction Result Card */}
        <div className="lg:col-span-5 space-y-4">
          {predicting ? (
            <div className="card-surface p-10 text-center space-y-4 border-emerald-200 bg-gradient-to-b from-emerald-50/60 to-white">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Computing Yield Forecast</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Applying feature engineering, One-Hot Encoding, and {selectedModel}...
                </p>
              </div>
            </div>
          ) : prediction ? (
            <div className="card-surface overflow-hidden border-emerald-200 shadow-md">
              <div className="bg-gradient-to-r from-forest-900 to-emerald-700 px-6 py-5 text-white">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                    <CheckCircle2 className="w-4 h-4" />
                    Prediction Saved (#{prediction.prediction_id})
                  </span>
                  <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full">
                    {prediction.model_used}
                  </span>
                </div>
                <h3 className="text-2xl font-extrabold mt-2">
                  {prediction.crop} · {prediction.state}
                </h3>
                <p className="text-xs text-emerald-100 mt-0.5">
                  {prediction.season} Season · Year {prediction.year}
                </p>
              </div>

              <div className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      Predicted Yield
                    </div>
                    <div className="text-2xl font-extrabold text-forest-950 mt-1">
                      {prediction.predicted_yield.toLocaleString(undefined, {
                        maximumFractionDigits: 3,
                      })}
                    </div>
                    <div className="text-xs font-medium text-emerald-700 mt-0.5">
                      {prediction.yield_unit}
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Estimated Total Production
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 mt-1">
                      {prediction.estimated_production.toLocaleString(undefined, {
                        maximumFractionDigits: 1,
                      })}
                    </div>
                    <div className="text-xs font-medium text-slate-500 mt-0.5">
                      {prediction.production_unit} (Yield × Area)
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-500 space-y-1 border-t border-slate-100 pt-4">
                  <div className="flex justify-between">
                    <span>Cultivated Area:</span>
                    <span className="font-semibold text-slate-700">
                      {prediction.area.toLocaleString()} ha
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Timestamp (UTC):</span>
                    <span className="font-semibold text-slate-700">
                      {new Date(prediction.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={downloadReport}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Prediction Report (.txt)
                </button>
              </div>
            </div>
          ) : (
            <div className="card-surface p-8 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Sprout className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Ready to Predict</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Select a state, crop, season, and input quantities on the left—or click a sample
                preset above—then run <strong>Predict Crop Yield</strong>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
