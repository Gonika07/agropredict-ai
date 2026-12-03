import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  CloudSun,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  Shield,
  Sparkles,
  Sprout,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/yield-prediction', label: 'Yield Prediction', icon: Sprout },
  { to: '/crop-recommendation', label: 'Crop Advisor', icon: Sparkles },
  { to: '/disease-detection', label: 'Disease Detection', icon: Leaf },
  { to: '/weather', label: 'Weather Intel', icon: CloudSun },
  { to: '/market', label: 'Market Prices', icon: Store },
  { to: '/chatbot', label: 'AI Assistant', icon: Bot },
  { to: '/model-performance', label: 'Model Metrics', icon: BarChart3 },
  { to: '/feature-importance', label: 'Explainability', icon: TrendingUp },
  { to: '/history', label: 'History', icon: History },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-stone-50 text-slate-900">
      <aside className="w-64 bg-forest-950 text-emerald-50 flex flex-col shrink-0">
        <div className="p-5 border-b border-forest-800 flex items-center gap-2.5">
          <Sprout className="w-7 h-7 text-emerald-400" />
          <div>
            <div className="font-bold text-lg leading-tight">AgroPredict AI</div>
            <div className="text-xs text-emerald-400">v2.0 Platform</div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-100/80 hover:bg-forest-900 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/admin'
                  ? 'bg-emerald-600 text-white'
                  : 'text-emerald-100/80 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              Admin Console
            </Link>
          )}
        </nav>

        <div className="p-4 border-t border-forest-800">
          <div className="text-xs text-emerald-300 truncate mb-2">{user?.email}</div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-emerald-100 hover:bg-forest-900 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-6 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
