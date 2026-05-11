import { useAuth } from '../context/AuthContext';
import OwnerDashboard from './owner/OwnerDashboard';
import CustomerDashboard from './customer/CustomerDashboard';

export default function Dashboard() {
  const { user } = useAuth();
  return user?.role === 'BUSINESS_OWNER' ? <OwnerDashboard /> : <CustomerDashboard />;
}
