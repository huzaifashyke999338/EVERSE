import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { SectionTitle, EmptyState, Skeleton, StatusPill } from '../components/ui.jsx';
import { formatDate } from '../utils/formatDate.js';

const OrganizerDashboard = () => {
  const [tournaments, setTournaments] = useState(null);

  useEffect(() => {
    api.get('/tournaments/me/organized').then(({ data }) => setTournaments(data)).catch(() => setTournaments([]));
  }, []);

  const active = tournaments?.filter((t) => ['registration', 'ongoing'].includes(t.status)) || [];
  const totalPrize = tournaments?.reduce((s, t) => s + (t.prizePool || 0), 0) || 0;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Organizer Dashboard</h1>
          <p className="text-sm text-gray-500">Manage your tournaments and registrations.</p>
        </div>
        <Link to="/create-tournament" className="btn-primary">+ New Tournament</Link>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card text-center">
          <p className="text-3xl font-extrabold text-neon-purple">{tournaments?.length ?? '—'}</p>
          <p className="text-xs uppercase text-gray-500">Total</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-extrabold text-green-400">{active.length}</p>
          <p className="text-xs uppercase text-gray-500">Active</p>
        </div>
        <div className="card text-center">
          <p className="text-3xl font-extrabold text-neon-cyan">${totalPrize}</p>
          <p className="text-xs uppercase text-gray-500">Prize Pool</p>
        </div>
      </div>

      <section>
        <SectionTitle>Your tournaments</SectionTitle>
        {tournaments === null ? (
          <Skeleton className="h-40 w-full" />
        ) : tournaments.length === 0 ? (
          <EmptyState
            icon="🏆"
            title="No tournaments yet"
            subtitle="Create your first tournament to get started."
            action={<Link to="/create-tournament" className="btn-primary">Create Tournament</Link>}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-gray-500">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Game</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Schedule</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tournaments.map((t) => (
                  <tr key={t._id} className="hover:bg-card/50">
                    <td className="px-4 py-3 font-semibold text-white">{t.name}</td>
                    <td className="px-4 py-3 text-gray-400">{t.game}</td>
                    <td className="px-4 py-3"><StatusPill status={t.status} /></td>
                    <td className="px-4 py-3 text-gray-500">{formatDate(t.schedule)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/tournaments/${t._id}`} className="text-neon-purple hover:underline">Manage →</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default OrganizerDashboard;
