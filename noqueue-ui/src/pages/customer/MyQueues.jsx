import { useState, useEffect } from 'react';
import { queueApi, businessApi } from '../../api/client';
import { useNavigate } from 'react-router-dom';
import { useQueueWebSocket } from '../../hooks/useWebSocket';
import { Wifi, WifiOff, Trash2 } from '../../components/icons';

function QueueTracker({ entry, onRemove, onUpdate }) {
  const [data, setData] = useState(entry);

  const { connected } = useQueueWebSocket(entry.queueId, (msg) => {
    const updates = {};
    if (msg.yourPosition != null) updates.position = msg.yourPosition;
    if (msg.estimatedWaitMinutes != null) updates.estimatedWaitMinutes = msg.estimatedWaitMinutes;
    if (msg.status) updates.status = msg.status;
    if (Object.keys(updates).length > 0) {
      setData(prev => ({ ...prev, ...updates }));
      onUpdate(updates);
    }
  });

  const STATUS_CONFIGS = {
    WAITING: { bg: 'bg-yellow-50 border-yellow-200', badge: 'bg-yellow-100 text-yellow-800', label: 'Waiting', icon: '⏳' },
    CALLED:  { bg: 'bg-blue-50 border-blue-300',   badge: 'bg-blue-100 text-blue-800',   label: 'Called!', icon: '📢' },
    COMPLETED: { bg: 'bg-green-50 border-green-200', badge: 'bg-green-100 text-green-700', label: 'Done',   icon: '✅' },
    SKIPPED:   { bg: 'bg-gray-50 border-gray-200',  badge: 'bg-gray-100 text-gray-600',  label: 'Skipped', icon: '⏭️' },
  };

  const cfg = STATUS_CONFIGS[data.status] || STATUS_CONFIGS.WAITING;

  return (
    <div className={`rounded-2xl border-2 p-5 shadow-sm ${cfg.bg} ${data.status === 'CALLED' ? 'shadow-blue-200' : ''}`}>
      {data.status === 'CALLED' && (
        <div className="mb-4 bg-blue-500 text-white text-center py-2 rounded-xl font-bold text-sm animate-bounce">
          🔔 It's your turn! Please proceed to the counter.
        </div>
      )}

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">{cfg.icon}</span>
            <h3 className="font-semibold text-gray-800">{data.businessName || 'Business'}</h3>
          </div>
          <p className="text-gray-500 text-sm mt-0.5 ml-7">{data.queueName || 'Queue'}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${connected ? 'text-green-600 bg-green-50' : 'text-gray-400 bg-gray-50'}`}>
            {connected ? <Wifi size={11} /> : <WifiOff size={11} />}
            {connected ? 'Live' : 'Offline'}
          </div>
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${cfg.badge}`}>{cfg.label}</span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 text-center">
        <div className="bg-white bg-opacity-70 rounded-xl p-3">
          <p className="text-2xl font-bold text-indigo-600">#{data.tokenNumber}</p>
          <p className="text-xs text-gray-400 mt-0.5">Your Token</p>
        </div>
        <div className="bg-white bg-opacity-70 rounded-xl p-3">
          <p className="text-2xl font-bold text-gray-800">{data.position ?? '—'}</p>
          <p className="text-xs text-gray-400 mt-0.5">Position</p>
        </div>
        <div className="bg-white bg-opacity-70 rounded-xl p-3">
          <p className="text-2xl font-bold text-amber-500">{data.estimatedWaitMinutes ?? '—'}</p>
          <p className="text-xs text-gray-400 mt-0.5">Est. wait (min)</p>
        </div>
      </div>

      {['COMPLETED', 'SKIPPED'].includes(data.status) && (
        <button onClick={onRemove}
          className="mt-4 flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors">
          <Trash2 size={12} /> Remove from list
        </button>
      )}
    </div>
  );
}

// Resolve queue name + business name for a backend entry that isn't in localStorage
async function resolveNames(queueId) {
  try {
    const { data: qStatus } = await queueApi.status(queueId);
    const q = qStatus.data || qStatus;
    let businessName = 'Business';
    if (q.businessId) {
      try {
        const { data: bRes } = await businessApi.getById(q.businessId);
        businessName = (bRes.data || bRes)?.name || 'Business';
      } catch { /* ignore */ }
    }
    return { queueName: q.name || 'Queue', businessName };
  } catch {
    return { queueName: 'Queue', businessName: 'Business' };
  }
}

export default function MyQueues() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function syncFromBackend() {
      // 1. Load whatever is cached locally (has names, token numbers, etc.)
      const cached = JSON.parse(localStorage.getItem('myQueues') || '[]');
      const cachedByQueueId = Object.fromEntries(cached.map(e => [e.queueId, e]));

      let merged = [...cached];

      try {
        const { data: res } = await queueApi.myQueues();
        const backendEntries = res.data || [];

        // Active statuses from backend
        const activeStatuses = new Set(['WAITING', 'CALLED', 'SERVING']);

        // Build a map of backend entries by queueId
        const backendByQueueId = {};
        for (const be of backendEntries) {
          backendByQueueId[be.queueId] = be;
        }

        // Update cached entries with fresh backend status/position/wait
        merged = merged.map(local => {
          const be = backendByQueueId[local.queueId];
          if (be) {
            return {
              ...local,
              tokenNumber: be.tokenNumber ?? local.tokenNumber,
              status: be.status ?? local.status,
              position: be.position ?? local.position,
              estimatedWaitMinutes: be.estimatedWaitMinutes ?? local.estimatedWaitMinutes,
            };
          }
          return local;
        });

        // Add backend entries that are NOT in localStorage (joined from another device / after logout)
        const newEntries = backendEntries.filter(
          be => activeStatuses.has(be.status) && !cachedByQueueId[be.queueId]
        );

        for (const be of newEntries) {
          const { queueName, businessName } = await resolveNames(be.queueId);
          if (!cancelled) {
            merged.push({
              queueId: be.queueId,
              businessName,
              queueName,
              tokenNumber: be.tokenNumber,
              position: be.position,
              estimatedWaitMinutes: be.estimatedWaitMinutes,
              status: be.status,
            });
          }
        }

        // Remove local entries where backend says they're gone (completed long ago, etc.)
        // Only remove WAITING/CALLED entries that the backend no longer has
        merged = merged.filter(local => {
          if (['COMPLETED', 'SKIPPED'].includes(local.status)) return true; // keep for user to dismiss
          return !!backendByQueueId[local.queueId]; // keep if backend still has it
        });

      } catch {
        // Network error — just use cached entries so page isn't broken
      }

      if (!cancelled) {
        setEntries(merged);
        localStorage.setItem('myQueues', JSON.stringify(merged));
        setLoading(false);
      }
    }

    syncFromBackend();
    return () => { cancelled = true; };
  }, []);

  const handleUpdate = (queueId, updates) => {
    setEntries(prev => {
      const next = prev.map(e => e.queueId === queueId ? { ...e, ...updates } : e);
      localStorage.setItem('myQueues', JSON.stringify(next));
      return next;
    });
  };

  const handleRemove = (queueId) => {
    setEntries(prev => {
      const next = prev.filter(e => e.queueId !== queueId);
      localStorage.setItem('myQueues', JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">My Queues</h1>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center shadow-sm">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-400 text-sm">Loading your queues…</p>
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 py-16 text-center shadow-sm">
          <div className="text-5xl mb-3">🎫</div>
          <h3 className="font-medium text-gray-700 mb-1">No queues yet</h3>
          <p className="text-gray-400 text-sm mb-5">Find a business and join their queue</p>
          <button onClick={() => navigate('/discover')}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
            Discover Businesses
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <QueueTracker
              key={entry.queueId}
              entry={entry}
              onUpdate={(updates) => handleUpdate(entry.queueId, updates)}
              onRemove={() => handleRemove(entry.queueId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
