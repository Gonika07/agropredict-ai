import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  Database,
  Download,
  Filter,
  Info,
  MapPin,
  RotateCcw,
  Sprout,
  Upload,
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';

const PIE_COLORS = [
  '#065f46',
  '#059669',
  '#10b981',
  '#34d399',
  '#0d9488',
  '#14b8a6',
  '#047857',
  '#6ee7b7',
  '#0f766e',
  '#2dd4bf',
  '#94a3b8',
];

export default function AnalyticsDashboard({ stats, refreshTrigger, onOpenUpload }) {
  const [filters, setFilters] = useState({
    state: 'All',
    crop: 'All',
    season: 'All',
    year: 'All',
  });
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getDashboardAnalytics(filters)
      .then((res) => {
        if (active) setAnalytics(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshTrigger]);

  const resetFilters = () =>
    setFilters({ state: 'All', crop: 'All', season: 'All', year: 'All' });

  const filterOptions = analytics?.filter_options || {
    states: [],
    crops: [],
    seasons: [],
    years: [],
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Agricultural Analytics Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Interactive exploratory visualizations powered by real dataset aggregations
            {stats?.dataset_source ? ` · ${stats.dataset_source}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-700" />
            Upload CSV / Retrain
          </button>
          <a
            href={api.getDashboardExportUrl(filters)}
            download
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export Filtered CSV
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Dataset Records"
          value={stats?.total_records ? stats.total_records.toLocaleString() : '—'}
          subtitle={
            stats?.year_range?.min
              ? `Years ${stats.year_range.min}–${stats.year_range.max}`
              : 'Cleaned records'
          }
          icon={Database}
          accent="emerald"
        />
        <StatCard
          title="Number of Crops"
          value={stats?.num_crops ?? '—'}
          subtitle={`${stats?.seasons_covered ?? '—'} agricultural seasons`}
          icon={Sprout}
          accent="forest"
        />
        <StatCard
          title="States Covered"
          value={stats?.states_covered ?? '—'}
          subtitle="Indian States & Union Territories"
          icon={MapPin}
          accent="teal"
        />
        <StatCard
          title="Best Performing ML Model"
          value={stats?.best_model ?? '—'}
          subtitle={
            stats?.best_model_r2 !== undefined && stats?.best_model_r2 !== null
              ? `Validation R² = ${stats.best_model_r2.toFixed(4)}`
              : 'Dynamic validation winner'
          }
          icon={Award}
          accent="emerald"
        />
      </div>

      {/* Dataset Inspection / Scale Note */}
      {stats?.coconut_scale_note && (
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3 flex items-start gap-2.5 text-xs text-emerald-950">
          <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <span>{stats.coconut_scale_note} </span>
            <span className="text-emerald-800">
              Cross-crop yield charts automatically exclude Coconut unless Coconut is explicitly
              selected in the Crop filter so staple crop comparisons remain readable.
            </span>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="card-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Filter className="w-3.5 h-3.5 text-emerald-700" />
            Dataset Filters
            {analytics && (
              <span className="ml-1 font-medium normal-case text-slate-500">
                ({analytics.filtered_count.toLocaleString()} matching records)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">State</label>
            <select
              value={filters.state}
              onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All States ({filterOptions.states.length})</option>
              {filterOptions.states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Crop</label>
            <select
              value={filters.crop}
              onChange={(e) => setFilters((f) => ({ ...f, crop: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Crops ({filterOptions.crops.length})</option>
              {filterOptions.crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Season</label>
            <select
              value={filters.season}
              onChange={(e) => setFilters((f) => ({ ...f, season: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Seasons</option>
              {filterOptions.seasons.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Year</label>
            <select
              value={filters.year}
              onChange={(e) => setFilters((f) => ({ ...f, year: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="All">All Years</option>
              {filterOptions.years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Computing agricultural analytics..." />
      ) : !analytics || analytics.filtered_count === 0 ? (
        <div className="card-surface p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-800">
            No dataset records match the selected filters.
          </p>
          <p className="text-sm text-slate-500">
            Try clearing one or more filters to view agricultural analytics.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-emerald-700 text-white"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Crop-wise Yield Comparison */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                1. Crop-wise Yield Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Average yield (tonnes/hectare) across top crops
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.crop_yield_comparison}
                  margin={{ top: 10, right: 16, left: 0, bottom: 38 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="crop"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-30}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val) => [`${val} t/ha`, 'Avg Yield']}
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="avg_yield" fill="#059669" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. State-wise Agricultural Productivity */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                2. State-wise Agricultural Productivity
              </h2>
              <p className="text-xs text-slate-500">
                Top states ranked by mean yield (tonnes/hectare)
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.state_productivity}
                  margin={{ top: 10, right: 16, left: 0, bottom: 44 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="state"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    angle={-30}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val) => [`${val} t/ha`, 'Avg Yield']}
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="avg_yield" fill="#065f46" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Rainfall vs Crop Yield */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                3. Annual Rainfall vs. Crop Yield
              </h2>
              <p className="text-xs text-slate-500">
                Sampled observations showing rainfall (mm) against yield
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="rainfall"
                    name="Rainfall"
                    unit=" mm"
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="yield"
                    name="Yield"
                    unit=" t/ha"
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload;
                      return (
                        <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-md text-xs space-y-0.5">
                          <div className="font-bold text-slate-900">
                            {pt.crop} ({pt.state})
                          </div>
                          <div>Rainfall: {pt.rainfall} mm</div>
                          <div>Yield: {pt.yield} t/ha</div>
                        </div>
                      );
                    }}
                  />
                  <Scatter data={analytics.rainfall_vs_yield} fill="#10b981" fillOpacity={0.65} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Seasonal Productivity Comparison */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                4. Seasonal Productivity Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Mean crop yield across Kharif, Rabi, Whole Year, and minor seasons
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.seasonal_productivity}
                  margin={{ top: 10, right: 16, left: 0, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="season" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val) => [`${val} t/ha`, 'Avg Yield']}
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="avg_yield" fill="#0d9488" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 5. Historical Yield Trends */}
          <div className="card-surface p-5 space-y-3 lg:col-span-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                5. Historical Yield Trends Over Time
              </h2>
              <p className="text-xs text-slate-500">
                Year-over-year mean crop yield trajectory across the selected slice
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.historical_yield_trend}
                  margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
                >
                  <defs>
                    <linearGradient id="yieldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip
                    formatter={(val, name) =>
                      name === 'avg_yield' ? [`${val} t/ha`, 'Avg Yield'] : [`${val} mm`, 'Avg Rainfall']
                    }
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="avg_yield"
                    stroke="#047857"
                    strokeWidth={2.5}
                    fill="url(#yieldFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 6. Crop Distribution */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                6. Crop Dataset Distribution
              </h2>
              <p className="text-xs text-slate-500">Share of observation records across top crops</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.crop_distribution}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={92}
                    paddingAngle={2}
                  >
                    {analytics.crop_distribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 7. Agricultural Production Distribution */}
          <div className="card-surface p-5 space-y-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                7. Agricultural Production Distribution
              </h2>
              <p className="text-xs text-slate-500">
                Total cumulative production (million tonnes / units) for top 10 crops
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.production_distribution}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    type="category"
                    dataKey="crop"
                    width={95}
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip
                    formatter={(val) => [`${Number(val).toLocaleString()}M`, 'Total Production']}
                    contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0' }}
                  />
                  <Bar dataKey="production_millions" fill="#059669" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
