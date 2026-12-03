import React, { useState } from 'react';
import { CloudSun, Droplets, Wind } from 'lucide-react';
import apiClient from '../../services/api/client';

export function WeatherPage() {
  const [location, setLocation] = useState('Nagpur');
  const [current, setCurrent] = useState<any>(null);
  const [forecast, setForecast] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const [cRes, fRes] = await Promise.all([
        apiClient.get('/weather/current', { params: { location } }),
        apiClient.get('/weather/forecast', { params: { location } }),
      ]);
      setCurrent(cRes.data);
      setForecast(fRes.data.forecast || []);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to fetch weather data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Weather Intelligence</h1>
        <p className="text-slate-600 text-sm">Live meteorological data & farming context powered by Open-Meteo.</p>
      </div>

      <form onSubmit={fetchWeather} className="flex gap-3">
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Enter city or district (e.g., Nagpur, Pune)"
          className="flex-1 px-4 py-2.5 rounded-lg border border-stone-300 bg-white"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Get Weather'}
        </button>
      </form>

      {error && <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

      {current && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-forest-950">{current.location}</h2>
              <p className="text-xs text-slate-500">Observed: {current.timestamp} ({current.provider})</p>
            </div>
            <div className="text-3xl font-bold text-emerald-700">{current.temperature_c}°C</div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="flex items-center gap-2 text-sm">
              <Droplets className="w-4 h-4 text-emerald-600" />
              <span>Humidity: {current.humidity_pct}%</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CloudSun className="w-4 h-4 text-emerald-600" />
              <span>Rain: {current.precipitation_mm} mm</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Wind className="w-4 h-4 text-emerald-600" />
              <span>Wind: {current.wind_speed_kmh} km/h</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-forest-900">
            <strong>Farming Advisory:</strong> {current.farming_advice}
          </div>
        </div>
      )}

      {forecast.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
          <h3 className="font-semibold text-forest-950 mb-3">7-Day Forecast</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-center text-xs">
            {forecast.map((d) => (
              <div key={d.date} className="p-2.5 rounded-xl bg-stone-50 border border-stone-200">
                <div className="font-medium text-slate-700">{d.date.slice(5)}</div>
                <div className="text-emerald-700 font-bold mt-1">{d.temp_max_c}° / {d.temp_min_c}°</div>
                <div className="text-slate-500 mt-1">{d.precipitation_mm} mm</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
