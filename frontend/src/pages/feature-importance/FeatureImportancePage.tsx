import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import apiClient from '../../services/api/client';

export function FeatureImportancePage() {
  const [items, setItems] = useState<any[]>([]);
  const [modelName, setModelName] = useState('');

  useEffect(() => {
    apiClient
      .get('/models/feature-importance')
      .then((res) => {
        setItems(res.data.feature_importances || []);
        setModelName(res.data.model || '');
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-forest-950">Feature Explainability</h1>
        <p className="text-slate-600 text-sm">
          Top predictive features for <span className="font-semibold">{modelName}</span>. Note: predictive importance indicates statistical contribution, not causal influence.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-6">
        <div className="h-96">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={items.slice(0, 12)} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="feature" type="category" width={140} />
              <Tooltip />
              <Bar dataKey="importance" fill="#15803d" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
