import { NavLink } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';

const links = [
  { to: '/', label: 'Home', icon: '🏠', exact: true },
  { to: '/tournaments', label: 'Tournaments', icon: '🏆' },
  { to: '/teams', label: 'Teams', icon: '🛡️' },
  { to: '/circles', label: 'Circles', icon: '🌐' },
  { to: '/leaderboard', label: 'Leaderboard', icon: '📊' },
  { to: '/feed', label: 'Feed', icon: '📰' },
  { to: '/messages', label: 'Messages', icon: '💬', auth: true },
];

const Sidebar = ({ open, onClose }) => {
  const { user } = useAuth();

  const items = [...links];
  if (user?.role === 'organizer' || user?.role === 'admin') {
    items.push({ to: '/create-tournament', label: 'Create Tournament', icon: '➕', auth: true });
  }
  if (user?.role === 'admin') {
    items.push({ to: '/admin', label: 'Admin', icon: '🛠️', auth: true });
  }
  if (user) {
    items.push({ to: '/dashboard', label: 'Dashboard', icon: '🎮', auth: true });
  }

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed left-0 top-16 z-40 h-[calc(100vh-4rem)] w-64 transform border-r border-border bg-surface transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="flex h-full flex-col gap-1 overflow-y-auto p-3">
          {items
            .filter((l) => !l.auth || user)
            .map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.exact}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-gradient-to-r from-neon-blue/20 to-neon-purple/20 text-white shadow-glow'
                      : 'text-gray-400 hover:bg-card hover:text-gray-200'
                  }`
                }
              >
                <span className="text-lg">{l.icon}</span>
                {l.label}
              </NavLink>
            ))}
          <div className="mt-auto rounded-xl border border-border bg-card p-3 text-xs text-gray-500">
            E-Verse v1.0 — compete, climb, conquer.
          </div>
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
