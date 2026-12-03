import { useEffect, useState } from 'react';
import apiClient from '../../services/api/client';

export function AdminPage() {
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/admin/overview'),
      apiClient.get('/admin/users'),
    ])
      .then(([oRes, uRes]) => {
        setOverview(oRes.data);
        setUsers(uRes.data || []);
      })
      .catch((err) => setError(err.response?.data?.detail || 'Admin access required'));
  }, []);

  if (error) {
    return <div className="p-4 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-forest-950">Administrator Console</h1>
      <div className="grid grid-cols-2 gap-4 max-w-lg">
        <div className="bg-white p-5 rounded-2xl border border-stone-200">
          <div className="text-sm text-slate-500">Registered Users</div>
          <div className="text-2xl font-bold text-forest-950 mt-1">{overview?.total_users ?? 0}</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-200">
          <div className="text-sm text-slate-500">Total Predictions</div>
          <div className="text-2xl font-bold text-forest-950 mt-1">{overview?.total_predictions ?? 0}</div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-stone-200 overflow-x-auto">
        <h2 className="font-semibold text-lg mb-4">Users</h2>
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase text-slate-500 border-b border-stone-200">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2 pr-4 font-medium">{u.full_name}</td>
                <td className="py-2 pr-4">{u.email}</td>
                <td className="py-2 pr-4">{u.role}</td>
                <td className="py-2">{u.is_active ? 'Active' : 'Disabled'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
