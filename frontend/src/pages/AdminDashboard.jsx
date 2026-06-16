import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import { SectionTitle, Skeleton } from '../components/ui.jsx';

const tabs = ['Analytics', 'Users', 'Tournaments', 'Circles', 'Posts'];

const AdminDashboard = () => {
  const [tab, setTab] = useState('Analytics');
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [circles, setCircles] = useState([]);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    api.get('/admin/analytics').then(({ data }) => setAnalytics(data)).catch(() => {});
  }, []);

  useEffect(() => {
    const map = {
      Users: ['/admin/users', setUsers],
      Tournaments: ['/admin/tournaments', setTournaments],
      Circles: ['/admin/circles', setCircles],
      Posts: ['/admin/posts', setPosts],
    };
    if (map[tab]) {
      api.get(map[tab][0]).then(({ data }) => map[tab][1](data)).catch((e) => toast.error(e.message));
    }
  }, [tab]);

  const suspend = async (id, suspend) => {
    await api.put(`/admin/users/${id}/suspend`, { suspend });
    setUsers((u) => u.map((x) => (x._id === id ? { ...x, isSuspended: suspend } : x)));
    toast.success(suspend ? 'User suspended' : 'User reinstated');
  };

  const cancelTournament = async (id) => {
    await api.put(`/admin/tournaments/${id}`, { status: 'cancelled' });
    setTournaments((t) => t.map((x) => (x._id === id ? { ...x, status: 'cancelled' } : x)));
    toast.success('Tournament cancelled');
  };

  const hidePost = async (id, hidden) => {
    await api.put(`/admin/posts/${id}/hide`, { hidden });
    setPosts((p) => p.map((x) => (x._id === id ? { ...x, hidden } : x)));
  };

  const deleteCircle = async (id) => {
    await api.delete(`/admin/circles/${id}`);
    setCircles((c) => c.filter((x) => x._id !== id));
    toast.success('Circle deleted');
  };

  const statCards = analytics
    ? [
        ['Total Users', analytics.totalUsers, 'text-neon-purple'],
        ['Active Tournaments', analytics.activeTournaments, 'text-green-400'],
        ['Teams', analytics.totalTeams, 'text-neon-blue'],
        ['Circles', analytics.totalCircles, 'text-neon-cyan'],
        ['Completed Matches', analytics.completedMatches, 'text-yellow-300'],
        ['Suspended', analytics.suspended, 'text-red-400'],
      ]
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Admin Control Center</h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t ? 'bg-neon-purple/20 text-white' : 'bg-card text-gray-400 hover:text-gray-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Analytics' &&
        (analytics ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {statCards.map(([label, val, cls]) => (
              <div key={label} className="card text-center">
                <p className={`text-4xl font-extrabold ${cls}`}>{val}</p>
                <p className="mt-1 text-xs uppercase tracking-wide text-gray-500">{label}</p>
              </div>
            ))}
          </div>
        ) : (
          <Skeleton className="h-40 w-full" />
        ))}

      {tab === 'Users' && (
        <Table
          head={['User', 'Email', 'Role', 'ELO', 'Status', '']}
          rows={users.map((u) => [
            u.username,
            u.email,
            u.role,
            u.elo,
            u.isSuspended ? <span className="text-red-400">Suspended</span> : <span className="text-green-400">Active</span>,
            u.role !== 'admin' && (
              <button
                onClick={() => suspend(u._id, !u.isSuspended)}
                className={u.isSuspended ? 'text-green-400 hover:underline' : 'text-red-400 hover:underline'}
              >
                {u.isSuspended ? 'Reinstate' : 'Suspend'}
              </button>
            ),
          ])}
        />
      )}

      {tab === 'Tournaments' && (
        <Table
          head={['Name', 'Organizer', 'Status', '']}
          rows={tournaments.map((t) => [
            t.name,
            t.organizer?.username || '—',
            t.status,
            t.status !== 'cancelled' && (
              <button onClick={() => cancelTournament(t._id)} className="text-red-400 hover:underline">
                Cancel
              </button>
            ),
          ])}
        />
      )}

      {tab === 'Circles' && (
        <Table
          head={['Name', 'Owner', 'Members', '']}
          rows={circles.map((c) => [
            c.name,
            c.owner?.username || '—',
            c.members?.length ?? 0,
            <button onClick={() => deleteCircle(c._id)} className="text-red-400 hover:underline">
              Delete
            </button>,
          ])}
        />
      )}

      {tab === 'Posts' && (
        <Table
          head={['Author', 'Content', 'State', '']}
          rows={posts.map((p) => [
            p.author?.username || '—',
            <span className="line-clamp-1 max-w-xs text-gray-400">{p.content || '(image)'}</span>,
            p.hidden ? <span className="text-red-400">Hidden</span> : <span className="text-green-400">Visible</span>,
            <button onClick={() => hidePost(p._id, !p.hidden)} className="text-neon-purple hover:underline">
              {p.hidden ? 'Unhide' : 'Hide'}
            </button>,
          ])}
        />
      )}
    </div>
  );
};

const Table = ({ head, rows }) => (
  <div className="overflow-x-auto rounded-2xl border border-border">
    <table className="w-full text-sm">
      <thead className="bg-surface text-left text-gray-500">
        <tr>{head.map((h, i) => <th key={i} className="px-4 py-3">{h}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-border">
        {rows.length === 0 ? (
          <tr><td colSpan={head.length} className="px-4 py-8 text-center text-gray-500">No data</td></tr>
        ) : (
          rows.map((r, i) => (
            <tr key={i} className="hover:bg-card/50">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-3 capitalize text-gray-300">{c}</td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default AdminDashboard;
