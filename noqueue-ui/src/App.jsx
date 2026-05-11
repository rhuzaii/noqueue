import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Layout from './components/Layout';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

// Owner pages
import QueueManage from './pages/owner/QueueManage';
import Analytics from './pages/owner/Analytics';
import Settings from './pages/owner/Settings';

// Customer pages
import Discover from './pages/customer/Discover';
import MyQueues from './pages/customer/MyQueues';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected — any authenticated user */}
          <Route path="/dashboard" element={
            <PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>
          } />

          {/* Customer routes */}
          <Route path="/discover" element={
            <PrivateRoute><Layout><Discover /></Layout></PrivateRoute>
          } />
          <Route path="/my-queues" element={
            <PrivateRoute><Layout><MyQueues /></Layout></PrivateRoute>
          } />

          {/* Owner routes */}
          <Route path="/queue-manage" element={
            <PrivateRoute><Layout><QueueManage /></Layout></PrivateRoute>
          } />
          <Route path="/analytics" element={
            <PrivateRoute><Layout><Analytics /></Layout></PrivateRoute>
          } />
          <Route path="/settings" element={
            <PrivateRoute><Layout><Settings /></Layout></PrivateRoute>
          } />

          {/* Redirect root */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
