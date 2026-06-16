import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth.js';
import { useSocketEvent } from '../hooks/useSocket.js';
import { Avatar } from './ui.jsx';
import api from '../api/axios.js';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  const loadUnread = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications');
      setUnread(data.unread);
    } catch {}
  };

  useEffect(() => {
    loadUnread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  useSocketEvent('achievement', loadUnread, [user?._id]);
  useSocketEvent('payment-confirmed', loadUnread, [user?._id]);

  const submitSearch = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-base/80 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-gray-400 hover:bg-card lg:hidden"
          aria-label="Toggle menu"
        >
          ☰
        </button>
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple font-black text-white">
            E
          </span>
          <span className="hidden text-lg font-extrabold tracking-tight text-white sm:block">
            E-Verse
          </span>
        </Link>

        <form onSubmit={submitSearch} className="mx-auto w-full max-w-md">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search players, teams, tournaments, circles…"
            className="input py-2 text-sm"
          />
        </form>

        {user ? (
          <div className="relative flex items-center gap-2">
            <button
              onClick={() => navigate('/notifications')}
              className="relative rounded-lg p-2 text-gray-300 hover:bg-card"
              aria-label="Notifications"
            >
              🔔
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-neon-pink px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>
            <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2">
              <Avatar src={user.avatar} name={user.username} size={34} ring />
            </button>
            {open && (
              <div
                className="absolute right-0 top-12 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-xl animate-fade-in"
                onMouseLeave={() => setOpen(false)}
              >
                <Link to={`/profile/${user._id}`} className="block rounded-lg px-3 py-2 text-sm hover:bg-card">
                  My Profile
                </Link>
                <Link to="/edit-profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-card">
                  Edit Profile
                </Link>
                <Link to="/dashboard" className="block rounded-lg px-3 py-2 text-sm hover:bg-card">
                  Dashboard
                </Link>
                <button
                  onClick={logout}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-400 hover:bg-card"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="btn-ghost py-2 text-sm">
              Login
            </Link>
            <Link to="/register" className="btn-primary py-2 text-sm">
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
