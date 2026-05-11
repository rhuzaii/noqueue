import { useState, useEffect } from 'react';
import { businessApi, queueApi } from '../../api/client';
import { Save } from '../../components/icons';

export default function Settings() {
  const [business, setBusiness] = useState(null);
  const [queues, setQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await businessApi.getMyBusinesses();
        const biz = Array.isArray(data.data) ? data.data[0] : data.data;
        setBusiness(biz);
        if (biz?.id) {
          const { data: qData } = await queueApi.getByBusiness(biz.id);
          setQueues(qData.data || []);
        }
      } catch { /* ignore */ }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-600" /></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      {saved && (
        <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg border border-green-200">
          ✓ Settings saved successfully
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
        <h2 className="font-semibold text-gray-800">Business Information</h2>
        {business ? (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
              <input defaultValue={business.name} readOnly className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input defaultValue={business.category} readOnly className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-600 capitalize" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business ID</label>
              <code className="block text-xs bg-gray-100 px-3 py-2 rounded-lg text-gray-500 break-all">{business.id}</code>
            </div>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">No business registered yet.</p>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-3">
        <h2 className="font-semibold text-gray-800">Queue Configuration</h2>
        {queues.length === 0 ? (
          <p className="text-gray-400 text-sm">No queues created yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {queues.map(q => (
              <div key={q.id} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800 text-sm">{q.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${q.status === 'OPEN' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {q.status === 'OPEN' ? 'Active' : q.status ?? 'Paused'}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">ID: {q.id}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h2 className="font-semibold text-gray-800 mb-3">API Reference</h2>
        <p className="text-sm text-gray-500 mb-3">Use these endpoints to integrate with your systems:</p>
        <div className="space-y-2 text-xs font-mono">
          {[
            ['GET', '/api/v1/businesses/nearby', 'Discover nearby businesses'],
            ['POST', '/api/v1/queue/join', 'Customer joins queue'],
            ['GET', '/api/v1/queue/waiting-list/:id', 'Get waiting list'],
            ['POST', '/api/v1/queue/callNext/:id', 'Call next customer'],
            ['WS', 'ws://localhost:8080/ws/queue', 'Real-time queue updates'],
          ].map(([method, path, desc]) => (
            <div key={path} className="flex items-start gap-3 bg-gray-50 px-3 py-2 rounded-lg">
              <span className={`w-10 text-center rounded px-1 py-0.5 text-white text-xs flex-shrink-0 ${
                method === 'GET' ? 'bg-green-500' : method === 'POST' ? 'bg-blue-500' : 'bg-purple-500'
              }`}>{method}</span>
              <div>
                <code className="text-gray-700">{path}</code>
                <p className="text-gray-400 font-sans text-xs mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
