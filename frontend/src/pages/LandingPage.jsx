import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Layers,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
} from 'lucide-react';

export default function LandingPage({ onNavigate, stats }) {
  const workflowSteps = [
    {
      step: '01',
      title: 'Data Ingestion & Leakage Guard',
      desc: 'Inspects Indian agricultural records across states, crops, and seasons while strictly excluding Production to eliminate target leakage.',
      icon: Database,
    },
    {
      step: '02',
      title: 'Feature Engineering & Scaling',
      desc: 'Computes per-hectare fertilizer and pesticide intensities, log-scaled area features, and applies One-Hot Encoding inside scikit-learn Pipelines.',
      icon: Layers,
    },
    {
      step: '03',
      title: 'Chronological Model Training',
      desc: 'Trains Linear Regression, Decision Tree, and Random Forest regressors on historical years and validates on future holdout years.',
      icon: GitBranch,
    },
    {
      step: '04',
      title: 'Inference & Explainability',
      desc: 'Generates real-time yield and production estimates via FastAPI, persists reports to SQLite, and surfaces Random Forest feature importances.',
      icon: SlidersHorizontal,
    },
  ];

  const algorithms = [
    {
      name: 'Linear Regression',
      type: 'Parametric Baseline',
      desc: 'Establishes an interpretable linear baseline over one-hot encoded crop/state indicators and standardized agronomic intensity features.',
    },
    {
      name: 'Decision Tree Regressor',
      type: 'Non-Linear Partitioning',
      desc: 'Captures sharp hierarchical splits across crop species, agro-climatic states, seasonal windows, and input dosage thresholds.',
    },
    {
      name: 'Random Forest Regressor',
      type: 'Ensemble Bagging',
      desc: 'Aggregates 120 decorrelated decision trees to reduce variance and extract robust Gini and permutation feature importances.',
    },
  ];

  const keyFeatures = [
    'Real-time yield (tonnes/ha) & total production inference using serialized Joblib pipelines',
    'Interactive 7-chart agricultural analytics dashboard with State, Crop, Season, and Year filters',
    'Chronological year-based validation with MAE, MSE, RMSE, R², and residual diagnostics',
    'Explainable AI view highlighting predictive feature contributions without causal overclaims',
    'SQLite-backed Prediction History with search, sorting, filtering, deletion, and CSV export',
    'Custom CSV dataset upload and one-click model retraining workflow',
  ];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-950 via-forest-900 to-emerald-800 text-white px-6 py-14 sm:px-12 sm:py-20 shadow-lg">
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, #34d399 0%, transparent 45%), radial-gradient(circle at 15% 85%, #10b981 0%, transparent 40%)',
          }}
        />
        <div className="relative max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-emerald-200 text-xs font-semibold tracking-wide">
            <Sprout className="w-3.5 h-3.5" />
            AgroPredict AI · Smart Agriculture Through Machine Learning
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
            Predict Smarter.{' '}
            <span className="text-emerald-300">Harvest Better.</span>
          </h1>

          <p className="text-base sm:text-lg text-emerald-50/90 max-w-2xl leading-relaxed">
            An intelligent crop yield prediction platform that transforms agricultural data into
            meaningful productivity insights using machine learning.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('predict')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-forest-950 font-bold text-sm shadow-md transition-all"
            >
              Predict Crop Yield
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm backdrop-blur-xs transition-all"
            >
              <BarChart3 className="w-4 h-4" />
              Explore Dashboard
            </button>
          </div>

          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/15">
              <div>
                <div className="text-2xl font-bold">{stats.total_records?.toLocaleString()}</div>
                <div className="text-xs text-emerald-200/80">Dataset Records</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.num_crops}</div>
                <div className="text-xs text-emerald-200/80">Indian Crops</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{stats.states_covered}</div>
                <div className="text-xs text-emerald-200/80">States &amp; UTs</div>
              </div>
              <div>
                <div className="text-lg font-bold truncate">{stats.best_model}</div>
                <div className="text-xs text-emerald-200/80">
                  Best Model (R² {stats.best_model_r2?.toFixed(3)})
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Introduction & Problem Statement */}
      <section className="grid lg:grid-cols-2 gap-6">
        <div className="card-surface p-7 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <TrendingUp className="w-4 h-4" />
            Project Introduction
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            End-to-End Machine Learning for Indian Agriculture
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Built as a B.Tech CSE (AI &amp; Data Science) Fundamentals of Machine Learning academic
            platform, AgroPredict AI integrates data cleaning, exploratory data analysis,
            anti-leakage feature engineering, multi-model regression benchmarking, and interactive
            decision analytics in a production-grade FastAPI and React architecture.
          </p>
        </div>

        <div className="card-surface p-7 space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            Agricultural Problem Statement
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            Bridging Yield Uncertainty Across Diverse Agro-Climatic Zones
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Indian crop productivity varies sharply across states, monsoon rainfall patterns,
            sowing seasons, and input intensities. Traditional static averages fail to capture
            regional non-linearities. Supervised regression models trained on multi-decade
            historical statistics provide quantitative yield forecasts and transparent risk insights.
          </p>
        </div>
      </section>

      {/* How the System Works */}
      <section className="space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            ML Lifecycle Architecture
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            How AgroPredict AI Works
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {workflowSteps.map(({ step, title, desc, icon: Icon }) => (
            <div key={step} className="card-surface card-hover p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-widest text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
                  STEP {step}
                </span>
                <Icon className="w-5 h-5 text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Key Features & Algorithms */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 card-surface p-7 space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Platform Capabilities</h2>
          <ul className="space-y-3">
            {keyFeatures.map((feat) => (
              <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-600">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-7 card-surface p-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Machine Learning Algorithms Used</h2>
            <button
              type="button"
              onClick={() => onNavigate('performance')}
              className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1"
            >
              View Evaluation Metrics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {algorithms.map((alg) => (
              <div
                key={alg.name}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  {alg.type}
                </div>
                <h3 className="text-sm font-bold text-slate-900">{alg.name}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{alg.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
