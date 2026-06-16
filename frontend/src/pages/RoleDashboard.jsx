import useAuth from '../hooks/useAuth.js';
import PlayerDashboard from './PlayerDashboard.jsx';
import OrganizerDashboard from './OrganizerDashboard.jsx';
import AdminDashboard from './AdminDashboard.jsx';

// Routes /dashboard to the appropriate dashboard for the user's role.
const RoleDashboard = () => {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'organizer') return <OrganizerDashboard />;
  return <PlayerDashboard />;
};

export default RoleDashboard;
