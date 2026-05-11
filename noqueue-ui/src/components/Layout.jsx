import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Search, BarChart2, Settings,
  LogOut, Menu, X, Bell, Users, Clipboard
} from './icons';
import { useState } from 'react';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isOwner = user?.role === 'BUSINESS_OWNER';
  const isCustomer = !isOwner;

  const navLinks = isOwner
    ? [
        { to: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
        { to: '/queue-manage', icon: <Clipboard size={18} />, label: 'Queue Mgmt' },
        { to: '/analytics', icon: <BarChart2 size={18} />, label: 'Analytics' },
        { to: '/settings', icon: <Settings size={18} />, label: 'Settings' },
      ]
    : [
        { to: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Dashboard' },
        { to: '/discover', icon: <Search size={18} />, label: 'Discover' },
        { to: '/my-queues', icon: <Users size={18} />, label: 'My Queues' },
      ];

  const active = (path) =>
    location.pathname === path
      ? 'bg-indigo-50 text-indigo-700 font-semibold'
      : 'text-gray-600 hover:bg-gray-100';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top navbar */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold text-indigo-600 text-xl">
            <span className="text-2xl">⚡</span> NoQ
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${active(l.to)}`}
              >
                {l.icon} {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden md:block text-sm text-gray-500">
              {user?.firstName} {user?.lastName}
              <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${isOwner ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                {isOwner ? 'Owner' : 'Customer'}
              </span>
            </span>
            <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors">
              <LogOut size={16} /> <span className="hidden md:inline">Logout</span>
            </button>
            <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {menuOpen && (
          <div className="md:hidden border-t border-gray-100 px-4 py-2 flex flex-col gap-1 bg-white">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${active(l.to)}`}
              >
                {l.icon} {l.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">
        {children}
      </main>

      <footer className="text-center text-xs text-gray-400 py-4 border-t border-gray-100">
        NoQ Platform © 2025 — Digital Queue Management
      </footer>
    </div>
  );
}
