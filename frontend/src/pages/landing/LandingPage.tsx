import { Link } from 'react-router-dom';
import { ArrowRight, BarChart3, Bot, CloudSun, Leaf, Sprout, TrendingUp } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      <header className="bg-forest-950 text-white border-b border-forest-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sprout className="w-7 h-7 text-emerald-400" />
            <span className="font-bold text-xl">AgroPredict AI</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-emerald-100 hover:text-white">
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-forest-950 via-forest-900 to-emerald-900 text-white py-24 px-6">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-sm font-medium border border-emerald-500/30">
            Smart Agriculture Through Machine Learning
          </span>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
            Predict Smarter. Harvest Better.
          </h1>
          <p className="text-lg md:text-xl text-emerald-100/85 max-w-2xl mx-auto">
            Transform agricultural data into intelligent farming decisions through machine learning,
            predictive analytics and AI-powered agricultural assistance.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-forest-950 font-semibold transition-colors"
            >
              Launch Platform <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/20 transition-colors"
            >
              Sign In to Dashboard
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto py-20 px-6">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-forest-950">Platform Capabilities</h2>
          <p className="text-slate-600 mt-2">
            End-to-end agricultural intelligence powered by real datasets and trained ML models.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: Sprout,
              title: 'Crop Yield Prediction',
              desc: 'Trained Random Forest & Decision Tree regressors on Indian agricultural data.',
            },
            {
              icon: Leaf,
              title: 'Plant Disease Detection',
              desc: 'Computer vision leaf analysis with confidence scoring and treatment guidance.',
            },
            {
              icon: Bot,
              title: 'AgroPredict AI Assistant',
              desc: 'Context-aware agricultural chatbot for soil, irrigation, and crop management.',
            },
            {
              icon: CloudSun,
              title: 'Weather Intelligence',
              desc: 'Real-time meteorological data and farming-specific rainfall & irrigation context.',
            },
            {
              icon: BarChart3,
              title: 'Model Explainability',
              desc: 'Transparent MAE, RMSE, R² metrics and feature importance visualizations.',
            },
            {
              icon: TrendingUp,
              title: 'Market Intelligence',
              desc: 'Crop-wise agricultural market price tracking in INR with verified timestamps.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-lg text-forest-950">{f.title}</h3>
                <p className="text-slate-600 text-sm mt-2">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="bg-forest-950 text-emerald-200/70 py-8 px-6 text-center text-sm">
        AgroPredict AI 2.0 — Smart Agriculture Through Machine Learning.
      </footer>
    </div>
  );
}
