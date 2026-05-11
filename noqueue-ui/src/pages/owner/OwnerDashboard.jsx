import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { businessApi, queueApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { PlusCircle, MapPin, Clipboard, BarChart2, Users, Clock } from '../../components/icons';

export default function OwnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [business, setBusiness] = useState(null);
  const [queues, setQueues] = useState([]);
  const [showRegForm, setShowRegForm] = useState(false);
  const [showQueueForm, setShowQueueForm] = useState(false);
  const [showLocationForm, setShowLocationForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bizForm, setBizForm] = useState({ name: '', category: 'clinic', description: '' });
  const [locForm, setLocForm] = useState({ address: '', city: '', latitude: '', longitude: '' });
  const [queueForm, setQueueForm] = useState({ name: 'General', avgServiceTimeMinutes: 10, activeStaffCount: 2 });

  useEffect(() => {
    loadBusiness();
  }, []);

  const loadBusiness = async () => {
    setLoading(true);
    try {
      const { data } = await businessApi.getMyBusinesses();
      const biz = Array.isArray(data.data) ? data.data[0] : data.data;
      setBusiness(biz);
      if (biz?.id) {
        const { data: qData } = await queueApi.getByBusiness(biz.id);
        setQueues(qData.data || []);
      }
    } catch (err) {
      if (err.response?.status !== 404) {
        setError('Failed to load business data');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterBusiness = async (e) => {
    e.preventDefault();
    try {
      const { data } = await businessApi.register(bizForm);
      setBusiness(data.data);
      setShowRegForm(false);
      setShowLocationForm(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register business');
    }
  };

  const handleAddLocation = async (e) => {
    e.preventDefault();
    try {
      await businessApi.addLocation({ ...locForm, businessId: business.id, latitude: parseFloat(locForm.latitude), longitude: parseFloat(locForm.longitude) });
      setShowLocationForm(false);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add location');
    }
  };

  const handleCreateQueue = async (e) => {
    e.preventDefault();
    try {
      const { data } = await queueApi.create({ ...queueForm, businessId: business.id, avgServiceTimeMinutes: parseInt(queueForm.avgServiceTimeMinutes), activeStaffCount: parseInt(queueForm.activeStaffCount) });
      setQueues((prev) => [...prev, data.data]);
      setShowQueueForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create queue');
    }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-600" /></div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome back, {user?.firstName}! 👋</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage your business queues</p>
        </div>
        {business && (
          <div className="flex gap-2">
            <button onClick={() => navigate('/queue-manage')} className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
              <Clipboard size={16} /> Manage Queues
            </button>
            <button onClick={() => navigate('/analytics')} className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
              <BarChart2 size={16} /> Analytics
            </button>
          </div>
        )}
      </div>

      {error && <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}

      {/* No business — prompt to create */}
      {!business && !showRegForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center shadow-sm">
          <div className="text-6xl mb-4">🏢</div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Set up your business</h2>
          <p className="text-gray-500 text-sm mb-6">Register your business to start managing queues</p>
          <button onClick={() => setShowRegForm(true)} className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors">
            Register Business
          </button>
        </div>
      )}

      {/* Register Business Form */}
      {showRegForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Register Your Business</h2>
          <form onSubmit={handleRegisterBusiness} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Business Name</label>
              <input required value={bizForm.name} onChange={e => setBizForm({ ...bizForm, name: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="e.g. Apollo Clinic" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select value={bizForm.category} onChange={e => setBizForm({ ...bizForm, category: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                {['clinic', 'hospital', 'bank', 'restaurant', 'salon', 'government', 'retail', 'other'].map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea value={bizForm.description} onChange={e => setBizForm({ ...bizForm, description: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" rows={2} />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">Register</button>
              <button type="button" onClick={() => setShowRegForm(false)} className="text-gray-500 px-5 py-2 rounded-lg text-sm hover:bg-gray-100 transition-colors">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Location Form */}
      {showLocationForm && business && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Business Location</h2>
          <form onSubmit={handleAddLocation} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <input required value={locForm.address} onChange={e => setLocForm({ ...locForm, address: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="123 Main St" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                <input required value={locForm.city} onChange={e => setLocForm({ ...locForm, city: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="Bangalore" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                <input required type="number" step="any" value={locForm.latitude} onChange={e => setLocForm({ ...locForm, latitude: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="12.9716" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                <input required type="number" step="any" value={locForm.longitude} onChange={e => setLocForm({ ...locForm, longitude: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" placeholder="77.5946" />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">Add Location</button>
              <button type="button" onClick={() => setShowLocationForm(false)} className="text-gray-500 px-5 py-2 rounded-lg text-sm hover:bg-gray-100 transition-colors">Skip</button>
            </div>
          </form>
        </div>
      )}

      {/* Business Info */}
      {business && (
        <>
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">{business.name}</h2>
                <span className="inline-block mt-1 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full capitalize">{business.category}</span>
                {business.description && <p className="text-gray-500 text-sm mt-2">{business.description}</p>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowLocationForm(true)} className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700 border border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50">
                  <MapPin size={14} /> Add Location
                </button>
              </div>
            </div>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Queues</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">{queues.length}</p>
                </div>
                <div className="bg-indigo-100 p-3 rounded-xl"><Clipboard className="text-indigo-600" size={22} /></div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Waiting Now</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {queues.reduce((sum, q) => sum + (q.waitingCount || 0), 0)}
                  </p>
                </div>
                <div className="bg-green-100 p-3 rounded-xl"><Users className="text-green-600" size={22} /></div>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Avg Service Time</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {queues.length > 0 ? Math.round(queues.reduce((s, q) => s + (q.avgServiceTimeMinutes || 0), 0) / queues.length) : 0}m
                  </p>
                </div>
                <div className="bg-amber-100 p-3 rounded-xl"><Clock className="text-amber-600" size={22} /></div>
              </div>
            </div>
          </div>

          {/* Queues List */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-800">Your Queues</h2>
              <button onClick={() => setShowQueueForm(!showQueueForm)} className="flex items-center gap-2 bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors">
                <PlusCircle size={16} /> New Queue
              </button>
            </div>

            {showQueueForm && (
              <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                <form onSubmit={handleCreateQueue} className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Queue Name</label>
                      <input required value={queueForm.name} onChange={e => setQueueForm({ ...queueForm, name: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Avg Service (min)</label>
                      <input required type="number" min="1" value={queueForm.avgServiceTimeMinutes} onChange={e => setQueueForm({ ...queueForm, avgServiceTimeMinutes: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Staff Count</label>
                      <input required type="number" min="1" value={queueForm.activeStaffCount} onChange={e => setQueueForm({ ...queueForm, activeStaffCount: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-700">Create</button>
                    <button type="button" onClick={() => setShowQueueForm(false)} className="text-gray-500 px-4 py-1.5 rounded-lg text-sm hover:bg-gray-100">Cancel</button>
                  </div>
                </form>
              </div>
            )}

            {queues.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                <div className="text-4xl mb-3">📋</div>
                <p className="text-sm">No queues yet. Create your first queue above.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {queues.map((q) => (
                  <div key={q.id} className="flex items-center justify-between px-6 py-4">
                    <div>
                      <p className="font-medium text-gray-800">{q.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {q.avgServiceTimeMinutes}min avg · {q.activeStaffCount} staff
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${q.status === 'OPEN' ? 'bg-green-100 text-green-700' : q.status === 'PAUSED' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-500'}`}>
                        {q.status === 'OPEN' ? 'Active' : q.status === 'PAUSED' ? 'Paused' : q.status}
                      </span>
                      <button onClick={() => navigate('/queue-manage', { state: { queueId: q.id } })}
                        className="text-sm text-indigo-600 hover:text-indigo-700 border border-indigo-200 px-3 py-1 rounded-lg hover:bg-indigo-50 transition-colors">
                        Manage
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
