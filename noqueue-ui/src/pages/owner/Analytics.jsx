import { useState, useEffect } from 'react';
import { businessApi, analyticsApi } from '../../api/client';
import { TrendingUp, Users, Clock, CheckSquare } from '../../components/icons';

// Simple bar chart using pure CSS/HTML
function SimpleBarChart({ data, dataKey, labelKey, color = '#6366f1', height = 180 }) {
  if (!data || data.length === 0) return <p className="text-gray-400 text-sm text-center py-8">No data</p>;
  const max = Math.max(...data.map(d => d[dataKey] || 0), 1);
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center flex-1 gap-1">
          <span className="text-xs text-gray-400">{d[dataKey] || 0}</span>
          <div
            className="w-full rounded-t-sm transition-all"
            style={{ height: `${((d[dataKey] || 0) / max) * (height - 40)}px`, backgroundColor: color }}
          />
          <span className="text-xs text-gray-400 truncate w-full text-center">{d[labelKey]}</span>
        </div>
      ))}
    </div>
  );
}

// Simple line chart using SVG
function SimpleLineChart({ data, dataKey, labelKey, color = '#10b981', height = 180 }) {
  if (!data || data.length === 0) return <p className="text-gray-400 text-sm text-center py-8">No data</p>;
  const values = data.map(d => d[dataKey] || 0);
  const max = Math.max(...values, 1);
  const min = 0;
  const w = 100 / (data.length - 1 || 1);
  const points = values.map((v, i) => `${i * w},${100 - ((v - min) / (max - min)) * 90}`).join(' ');
  return (
    <div>
      <svg viewBox={`0 0 100 100`} style={{ height: height - 20 }} className="w-full" preserveAspectRatio="none">
        <polyline fill="none" stroke={color} strokeWidth="2" points={points} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between mt-1">
        {data.filter((_, i) => i % Math.ceil(data.length / 6) === 0).map((d, i) => (
          <span key={i} className="text-xs text-gray-400">{d[labelKey]}</span>
        ))}
      </div>
    </div>
  );
}

export default function Analytics() {
  const [business, setBusiness] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await businessApi.getMyBusinesses();
        const biz = Array.isArray(data.data) ? data.data[0] : data.data;
        setBusiness(biz);
        if (biz?.id) {
          await loadAnalytics(biz.id, days);
        }
      } catch { setError('Failed to load business'); }
      finally { setLoading(false); }
    })();
  }, []);

  const loadAnalytics = async (bizId, d) => {
    setLoading(true);
    try {
      const { data } = await analyticsApi.dashboard(bizId, d);
      setAnalytics(data.data);
    } catch { setError('Analytics data not available yet'); }
    finally { setLoading(false); }
  };

  const handleDaysChange = async (d) => {
    setDays(d);
    if (business?.id) await loadAnalytics(business.id, d);
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-600" /></div>;

  // Backend returns flat structure: totalJoined, totalCompleted, avgWaitMinutes, completionRate, dailyStats[]
  const stats = analytics || {};
  const dailyData = analytics?.dailyStats || [];
  const hourlyData = [];   // not in current backend response
  const queueData = [];    // not in current backend response

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
        <div className="flex gap-2">
          {[7, 14, 30].map(d => (
            <button key={d} onClick={() => handleDaysChange(d)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${days === d ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {error && <div className="bg-amber-50 text-amber-700 text-sm px-4 py-3 rounded-lg border border-amber-200">{error}</div>}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Joined', value: stats.totalJoined ?? '—', icon: <Users size={20} />, color: 'indigo', bg: 'bg-indigo-100', text: 'text-indigo-600' },
          { label: 'Avg Wait Time', value: stats.avgWaitMinutes != null ? `${Math.round(stats.avgWaitMinutes)}m` : '—', icon: <Clock size={20} />, color: 'amber', bg: 'bg-amber-100', text: 'text-amber-600' },
          { label: 'Completion Rate', value: stats.completionRate != null ? `${Math.round(stats.completionRate)}%` : '—', icon: <CheckSquare size={20} />, color: 'green', bg: 'bg-green-100', text: 'text-green-600' },
          { label: 'Total Completed', value: stats.totalCompleted ?? '—', icon: <TrendingUp size={20} />, color: 'purple', bg: 'bg-purple-100', text: 'text-purple-600' },
        ].map(({ label, value, icon, bg, text }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
              </div>
              <div className={`${bg} p-3 rounded-xl ${text}`}>{icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Daily chart */}
      {dailyData.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Daily Customers Served</h2>
          <SimpleBarChart data={dailyData} dataKey="count" labelKey="date" color="#6366f1" />
        </div>
      )}

      {/* Hourly chart */}
      {hourlyData.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Hourly Distribution</h2>
          <SimpleLineChart data={hourlyData} dataKey="count" labelKey="hour" color="#10b981" />
        </div>
      )}

      {/* Queue breakdown table */}
      {queueData.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="font-semibold text-gray-800 mb-4">Queue Breakdown</h2>
          <div className="space-y-3">
            {queueData.map((q, i) => {
              const max = Math.max(...queueData.map(x => x.count), 1);
              return (
                <div key={i}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700">{q.queueName}</span>
                    <span className="text-gray-500">{q.count} served</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${(q.count / max) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!analytics && !error && (
        <div className="bg-white rounded-xl border border-gray-200 py-16 text-center">
          <div className="text-5xl mb-3">📊</div>
          <p className="text-gray-400">Analytics data will appear once customers start using your queues.</p>
        </div>
      )}
    </div>
  );
}
