import { useState, useEffect, useCallback } from 'react';
import { businessApi, queueApi } from '../../api/client';
import { useQueueWebSocket } from '../../hooks/useWebSocket';
import { Users, SkipForward, CheckCircle, Bell, UserPlus, Wifi, WifiOff } from '../../components/icons';

const STATUS_COLOR = {
  WAITING: 'bg-yellow-100 text-yellow-800',
  CALLED: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  SKIPPED: 'bg-gray-100 text-gray-600',
};

export default function QueueManage() {
  const [business, setBusiness] = useState(null);
  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState(null);
  const [waitingList, setWaitingList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [showWalkin, setShowWalkin] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [error, setError] = useState('');

  const refreshList = useCallback(async (queueId) => {
    if (!queueId) return;
    try {
      const { data } = await queueApi.waitingList(queueId);
      setWaitingList(data.data || []);
    } catch { /* ignore */ }
  }, []);

  const { connected } = useQueueWebSocket(selectedQueue?.id, (msg) => {
    if (msg.waitingList) setWaitingList(msg.waitingList);
    else refreshList(selectedQueue?.id);
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await businessApi.getMyBusinesses();
        const biz = Array.isArray(data.data) ? data.data[0] : data.data;
        setBusiness(biz);
        if (biz?.id) {
          const { data: qData } = await queueApi.getByBusiness(biz.id);
          const list = qData.data || [];
          setQueues(list);
          if (list.length > 0) setSelectedQueue(list[0]);
        }
      } catch { setError('Failed to load business'); }
      finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    if (selectedQueue?.id) refreshList(selectedQueue.id);
  }, [selectedQueue, refreshList]);

  const handleCallNext = async () => {
    setActionLoading('call');
    try {
      await queueApi.callNext(selectedQueue.id);
      await refreshList(selectedQueue.id);
    } catch (err) {
      setError(err.response?.data?.message || 'No customers waiting');
    } finally { setActionLoading(null); }
  };

  const handleComplete = async (entryId) => {
    setActionLoading(entryId);
    try {
      await queueApi.complete(entryId);
      await refreshList(selectedQueue.id);
    } finally { setActionLoading(null); }
  };

  const handleSkip = async (entryId) => {
    setActionLoading(entryId + '-skip');
    try {
      await queueApi.skip(entryId);
      await refreshList(selectedQueue.id);
    } finally { setActionLoading(null + '-skip'); }
  };

  const handleWalkin = async (e) => {
    e.preventDefault();
    try {
      await queueApi.addWalkin({ queueId: selectedQueue.id, customerName: walkinName, customerPhone: walkinPhone });
      setShowWalkin(false);
      setWalkinName(''); setWalkinPhone('');
      await refreshList(selectedQueue.id);
    } catch (err) {
      setError(err.response?.data?.message || 'Walk-in failed');
    }
  };

  const waiting = waitingList.filter(e => e.status === 'WAITING');
  const called = waitingList.filter(e => e.status === 'CALLED');

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-600" /></div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Queue Management</h1>
        <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${connected ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-500 border-gray-200'}`}>
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? 'Live' : 'Disconnected'}
        </div>
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg border border-red-200">{error} <button onClick={() => setError('')} className="ml-2 underline">Dismiss</button></div>}

      {/* Queue selector */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {queues.map(q => (
          <button key={q.id} onClick={() => setSelectedQueue(q)}
            className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${selectedQueue?.id === q.id ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
            {q.name}
          </button>
        ))}
      </div>

      {selectedQueue && (
        <>
          {/* Controls */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <h2 className="font-semibold text-gray-800 text-lg">{selectedQueue.name}</h2>
                <p className="text-sm text-gray-500">{waiting.length} waiting · {called.length} being served · {selectedQueue.avgServiceTimeMinutes}min avg</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowWalkin(true)}
                  className="flex items-center gap-2 border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                  <UserPlus size={16} /> Walk-in
                </button>
                <button onClick={handleCallNext} disabled={actionLoading === 'call' || waiting.length === 0}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50">
                  <Bell size={16} />
                  {actionLoading === 'call' ? 'Calling…' : 'Call Next'}
                </button>
              </div>
            </div>
          </div>

          {/* Walk-in form */}
          {showWalkin && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h3 className="font-medium text-amber-800 mb-3">Add Walk-in Customer</h3>
              <form onSubmit={handleWalkin} className="flex flex-wrap gap-3">
                <input required value={walkinName} onChange={e => setWalkinName(e.target.value)}
                  placeholder="Customer name" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                <input value={walkinPhone} onChange={e => setWalkinPhone(e.target.value)}
                  placeholder="Phone (optional)" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
                <button type="submit" className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-600">Add</button>
                <button type="button" onClick={() => setShowWalkin(false)} className="text-gray-500 px-4 py-2 rounded-lg text-sm hover:bg-gray-100">Cancel</button>
              </form>
            </div>
          )}

          {/* Currently being served */}
          {called.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-blue-700 mb-2 uppercase tracking-wide">Currently Serving</h3>
              <div className="space-y-2">
                {called.map(entry => (
                  <div key={entry.id} className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold text-blue-700">#{entry.tokenNumber}</span>
                        <span className="text-sm text-gray-700">{entry.customerName || 'Customer'}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">Called at {entry.calledAt ? new Date(entry.calledAt).toLocaleTimeString() : '—'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleSkip(entry.id)} disabled={actionLoading === entry.id + '-skip'}
                        className="flex items-center gap-1 text-sm text-gray-600 border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                        <SkipForward size={14} /> Skip
                      </button>
                      <button onClick={() => handleComplete(entry.id)} disabled={actionLoading === entry.id}
                        className="flex items-center gap-1 text-sm text-white bg-green-600 px-3 py-1.5 rounded-lg hover:bg-green-700 transition-colors">
                        <CheckCircle size={14} /> {actionLoading === entry.id ? 'Completing…' : 'Complete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Waiting list */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-2 uppercase tracking-wide flex items-center gap-2">
              <Users size={14} /> Waiting List ({waiting.length})
            </h3>
            {waiting.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 py-10 text-center">
                <div className="text-4xl mb-2">🎉</div>
                <p className="text-gray-400 text-sm">Queue is empty!</p>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100 overflow-hidden">
                {waiting.map((entry, idx) => (
                  <div key={entry.id} className="flex items-center justify-between px-5 py-3">
                    <div className="flex items-center gap-4">
                      <span className="text-gray-400 text-sm w-5">{idx + 1}</span>
                      <div>
                        <span className="font-semibold text-gray-800">#{entry.tokenNumber}</span>
                        <span className="ml-2 text-sm text-gray-600">{entry.customerName || 'Customer'}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {entry.estimatedWaitMinutes != null && (
                        <span className="text-xs text-gray-400">~{entry.estimatedWaitMinutes}min</span>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[entry.status]}`}>{entry.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {queues.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 py-12 text-center">
          <p className="text-gray-400">No queues found. Create one from the Dashboard.</p>
        </div>
      )}
    </div>
  );
}
