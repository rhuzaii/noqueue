import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { queueApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Clock, Ticket, Search, MapPin } from '../../components/icons';
import { useQueueWebSocket } from '../../hooks/useWebSocket';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [myEntries, setMyEntries] = useState([]);
  const [loading, setLoading] = useState(false);

  // Track queues from localStorage, refresh status from server
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('myQueues') || '[]');
    setMyEntries(saved);
    // Refresh all entries at once via my-queues endpoint
    (async () => {
      try {
        const { data } = await queueApi.myQueues();
        const serverEntries = data.data || [];
        setMyEntries(prev => {
          const updated = prev.map(localEntry => {
            const serverEntry = serverEntries.find(e => String(e.queueId) === String(localEntry.queueId));
            return serverEntry ? { ...localEntry, ...serverEntry } : localEntry;
          });
          localStorage.setItem('myQueues', JSON.stringify(updated));
          return updated;
        });
      } catch { /* ignore — user may not have joined any queues */ }
    })();
  }, []);

  const STATUS_COLOR = {
    WAITING: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    CALLED: 'bg-blue-50 border-blue-300 text-blue-800',
    COMPLETED: 'bg-green-50 border-green-200 text-green-700',
    SKIPPED: 'bg-gray-50 border-gray-200 text-gray-600',
  };

  const STATUS_ICON = {
    WAITING: '⏳',
    CALLED: '📢',
    COMPLETED: '✅',
    SKIPPED: '⏭️',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.firstName}! 👋</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your queues in real time</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button onClick={() => navigate('/discover')}
          className="bg-indigo-600 hover:bg-indigo-700 transition-colors text-white rounded-2xl p-6 text-left shadow-sm">
          <Search size={28} className="mb-3 opacity-90" />
          <h3 className="font-semibold text-lg">Find Nearby Queues</h3>
          <p className="text-indigo-200 text-sm mt-1">Discover businesses around you</p>
        </button>
        <button onClick={() => navigate('/my-queues')}
          className="bg-white hover:bg-gray-50 transition-colors border border-gray-200 rounded-2xl p-6 text-left shadow-sm">
          <Ticket size={28} className="mb-3 text-indigo-400" />
          <h3 className="font-semibold text-lg text-gray-800">My Active Queues</h3>
          <p className="text-gray-400 text-sm mt-1">Track your queue positions</p>
        </button>
      </div>

      {/* Active Queues Summary */}
      {myEntries.filter(e => ['WAITING', 'CALLED'].includes(e.status)).length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-700">Active Queues</h2>
          {myEntries.filter(e => ['WAITING', 'CALLED'].includes(e.status)).map(entry => (
            <ActiveQueueCard key={entry.queueId} entry={entry} onUpdate={(updated) => {
              setMyEntries(prev => {
                const next = prev.map(e => e.queueId === entry.queueId ? { ...e, ...updated } : e);
                localStorage.setItem('myQueues', JSON.stringify(next));
                return next;
              });
            }} />
          ))}
        </div>
      )}

      {myEntries.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 py-14 text-center shadow-sm">
          <div className="text-5xl mb-3">🎫</div>
          <h3 className="font-medium text-gray-700 mb-1">No active queues</h3>
          <p className="text-gray-400 text-sm mb-5">Find nearby businesses to join their queue</p>
          <button onClick={() => navigate('/discover')}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Discover Businesses
          </button>
        </div>
      )}
    </div>
  );
}

function ActiveQueueCard({ entry, onUpdate }) {
  const [data, setData] = useState(entry);

  const { connected } = useQueueWebSocket(entry.queueId, (msg) => {
    if (msg.yourPosition != null) {
      setData(prev => ({ ...prev, position: msg.yourPosition, estimatedWaitMinutes: msg.estimatedWaitMinutes }));
      onUpdate({ position: msg.yourPosition, estimatedWaitMinutes: msg.estimatedWaitMinutes });
    }
  });

  if (data.status === 'CALLED') {
    return (
      <div className="bg-blue-50 border-2 border-blue-400 rounded-2xl p-5 animate-pulse-subtle">
        <div className="flex items-center gap-3">
          <span className="text-3xl">📢</span>
          <div>
            <p className="font-bold text-blue-800 text-lg">It's your turn!</p>
            <p className="text-blue-600 text-sm">{data.businessName} — Token #{data.tokenNumber}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold text-gray-800">{data.businessName || 'Queue'}</p>
          <p className="text-gray-500 text-sm">{data.queueName}</p>
        </div>
        <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${connected ? 'text-green-600 border-green-200 bg-green-50' : 'text-gray-400 border-gray-200 bg-gray-50'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-500' : 'bg-gray-400'}`} />
          {connected ? 'Live' : 'Offline'}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="text-center">
          <p className="text-2xl font-bold text-indigo-600">#{data.tokenNumber}</p>
          <p className="text-xs text-gray-400 mt-0.5">Your Token</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-800">{data.position ?? '—'}</p>
          <p className="text-xs text-gray-400 mt-0.5">Position</p>
        </div>
        <div className="text-center">
          <p className="text-2xl font-bold text-amber-500">{data.estimatedWaitMinutes ?? '—'}</p>
          <p className="text-xs text-gray-400 mt-0.5">Est. wait (min)</p>
        </div>
      </div>
    </div>
  );
}
