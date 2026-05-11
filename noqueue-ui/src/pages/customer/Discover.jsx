import { useState } from 'react';
import { discoveryApi, queueApi } from '../../api/client';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Clock, Users, ChevronRight } from '../../components/icons';

const CATEGORIES = ['all', 'clinic', 'hospital', 'bank', 'restaurant', 'salon', 'government', 'retail'];

const CATEGORY_ICONS = {
  clinic: '🏥', hospital: '🏨', bank: '🏦', restaurant: '🍽️',
  salon: '✂️', government: '🏛️', retail: '🛍️', all: '🌍',
};

export default function Discover() {
  const navigate = useNavigate();
  const [lat, setLat] = useState('12.9716');
  const [lon, setLon] = useState('77.5946');
  const [radius, setRadius] = useState('10');
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [joiningId, setJoiningId] = useState(null);
  const [queues, setQueues] = useState({});
  const [expandedBiz, setExpandedBiz] = useState(null);
  const [alreadyInQueue, setAlreadyInQueue] = useState(false);
  const [myActiveQueueIds, setMyActiveQueueIds] = useState(() => {
    // Seed from localStorage so buttons reflect current state immediately
    const saved = JSON.parse(localStorage.getItem('myQueues') || '[]');
    return new Set(saved.filter(e => ['WAITING','CALLED','SERVING'].includes(e.status)).map(e => e.queueId));
  });

  const getMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude.toFixed(4)); setLon(pos.coords.longitude.toFixed(4)); },
      () => setError('Location access denied')
    );
  };

  const handleSearch = async (e) => {
    e?.preventDefault();
    setError('');
    setAlreadyInQueue(false);
    setLoading(true);
    try {
      const params = { lat: parseFloat(lat), lon: parseFloat(lon), radius: parseFloat(radius) };
      if (category !== 'all') params.category = category;
      if (q.trim()) params.q = q.trim();
      const { data } = await discoveryApi.nearby(params);
      setResults(data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const loadQueues = async (businessId) => {
    if (queues[businessId]) { setExpandedBiz(businessId); return; }
    try {
      const { data } = await queueApi.getByBusiness(businessId);
      setQueues(prev => ({ ...prev, [businessId]: data.data || [] }));
      setExpandedBiz(businessId);
    } catch { setError('Could not load queues for this business'); }
  };

  const handleJoin = async (queueId, businessName, queueName) => {
    setJoiningId(queueId);
    try {
      const { data } = await queueApi.join({ queueId });
      const entry = data.data;
      // Save to localStorage for dashboard tracking
      const saved = JSON.parse(localStorage.getItem('myQueues') || '[]');
      const updated = [...saved.filter(e => e.queueId !== queueId), {
        queueId,
        businessName,
        queueName,
        tokenNumber: entry.tokenNumber,
        position: entry.position,
        estimatedWaitMinutes: entry.estimatedWaitMinutes,
        status: 'WAITING',
      }];
      localStorage.setItem('myQueues', JSON.stringify(updated));
      setMyActiveQueueIds(prev => new Set([...prev, queueId]));
      navigate('/my-queues');
    } catch (err) {
      const msg = err.response?.data?.message || '';
      if (msg.toLowerCase().includes('already')) {
        setAlreadyInQueue(true);
        setError('');
      } else if (msg.toLowerCase().includes('capacity') || msg.toLowerCase().includes('full')) {
        setError('This queue is currently full. Please try again later.');
      } else {
        setError(msg || 'Failed to join queue. Please try again.');
      }
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Discover Nearby Businesses</h1>

      {/* Search controls */}
      <form onSubmit={handleSearch} className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
        <div className="flex gap-2 flex-wrap">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Latitude</label>
            <input value={lat} onChange={e => setLat(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Longitude</label>
            <input value={lon} onChange={e => setLon(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="w-24">
            <label className="block text-xs font-medium text-gray-600 mb-1">Radius (km)</label>
            <input type="number" value={radius} onChange={e => setRadius(e.target.value)} min="1" max="100"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <div className="flex items-end">
            <button type="button" onClick={getMyLocation}
              className="flex items-center gap-1 border border-gray-200 text-gray-600 px-3 py-2 rounded-lg text-sm hover:bg-gray-50">
              <MapPin size={14} /> Use My Location
            </button>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap items-end">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs font-medium text-gray-600 mb-1">Search</label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name…"
                className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>
          </div>
          <button type="submit" disabled={loading}
            className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center gap-2">
            {loading ? <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />Searching</> : <><Search size={14} /> Search</>}
          </button>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(c => (
            <button key={c} type="button" onClick={() => setCategory(c)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${category === c ? 'bg-indigo-100 border-indigo-300 text-indigo-700' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-gray-300'}`}>
              {CATEGORY_ICONS[c] || '📍'} {c.charAt(0).toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
      </form>

      {alreadyInQueue && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-blue-700 text-sm">
            <span className="text-lg">🎫</span>
            <span>You already have an active token in this queue.</span>
          </div>
          <button onClick={() => navigate('/my-queues')}
            className="flex-shrink-0 bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors font-medium">
            View My Queues
          </button>
        </div>
      )}
      {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}

      {/* Results */}
      {results.length > 0 && (
        <p className="text-sm text-gray-500">{results.length} business{results.length !== 1 ? 'es' : ''} found</p>
      )}

      <div className="space-y-3">
        {results.map((biz) => (
          <div key={biz.locationId} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-800">{biz.name}</h3>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full capitalize">
                      {CATEGORY_ICONS[biz.category] || '📍'} {biz.category}
                    </span>
                    {biz.isOpen !== false && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Open</span>
                    )}
                  </div>
                  {biz.description && <p className="text-gray-500 text-sm mt-1">{biz.description}</p>}
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
                    <span className="flex items-center gap-1"><MapPin size={11} /> {biz.address}, {biz.city}</span>
                    {biz.waitingCount > 0 && <span className="flex items-center gap-1"><Users size={11} /> {biz.waitingCount} waiting</span>}
                    {biz.currentWaitMinutes > 0 && <span className="flex items-center gap-1"><Clock size={11} /> ~{biz.currentWaitMinutes}m wait</span>}
                  </div>
                </div>
                <button onClick={() => expandedBiz === biz.businessId ? setExpandedBiz(null) : loadQueues(biz.businessId)}
                  className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 ml-3 flex-shrink-0">
                  View Queues <ChevronRight size={14} className={`transition-transform ${expandedBiz === biz.businessId ? 'rotate-90' : ''}`} />
                </button>
              </div>
            </div>

            {expandedBiz === biz.businessId && queues[biz.businessId] && (
              <div className="border-t border-gray-100 bg-gray-50 px-5 py-3 space-y-2">
                {queues[biz.businessId].length === 0 ? (
                  <p className="text-sm text-gray-400">No active queues available</p>
                ) : (
                  queues[biz.businessId].map(q => (
                    <div key={q.id} className="flex items-center justify-between bg-white rounded-xl px-4 py-3 border border-gray-200">
                      <div>
                        <p className="font-medium text-sm text-gray-800">{q.name}</p>
                        <p className="text-xs text-gray-400">{q.avgServiceTimeMinutes}min avg · {q.activeStaffCount} staff</p>
                      </div>
                      {myActiveQueueIds.has(q.id) ? (
                        <button onClick={() => navigate('/my-queues')}
                          className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors">
                          ✓ In Queue
                        </button>
                      ) : (
                        <button onClick={() => handleJoin(q.id, biz.name, q.name)} disabled={joiningId === q.id || q.status === 'CLOSED' || q.status === 'COMPLETED'}
                          className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50">
                          {joiningId === q.id ? 'Joining…' : (q.status === 'CLOSED' || q.status === 'COMPLETED') ? 'Closed' : 'Join Queue'}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {results.length === 0 && !loading && (
        <div className="bg-white rounded-xl border border-gray-200 py-14 text-center">
          <div className="text-5xl mb-3">🔍</div>
          <p className="text-gray-400 text-sm">Search for businesses near you to get started</p>
        </div>
      )}
    </div>
  );
}
