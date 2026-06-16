import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import TournamentCard from '../components/TournamentCard.jsx';
import { SectionTitle, EmptyState, SkeletonGrid } from '../components/ui.jsx';

const statuses = ['', 'registration', 'upcoming', 'ongoing', 'completed'];

const Tournaments = () => {
  const [tournaments, setTournaments] = useState(null);
  const [filters, setFilters] = useState({ game: '', region: '', status: '', online: '' });

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    setTournaments(null);
    api.get('/tournaments', { params }).then(({ data }) => setTournaments(data)).catch(() => setTournaments([]));
  }, [filters]);

  return (
    <div className="space-y-6">
      <SectionTitle>Tournaments</SectionTitle>

      <div className="flex flex-wrap gap-3">
        <input className="input max-w-[160px]" placeholder="Game" value={filters.game} onChange={(e) => setFilters({ ...filters, game: e.target.value })} />
        <input className="input max-w-[160px]" placeholder="Region" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} />
        <select className="input max-w-[160px]" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          {statuses.map((s) => (
            <option key={s} value={s}>{s ? s[0].toUpperCase() + s.slice(1) : 'All statuses'}</option>
          ))}
        </select>
        <select className="input max-w-[160px]" value={filters.online} onChange={(e) => setFilters({ ...filters, online: e.target.value })}>
          <option value="">Online & Offline</option>
          <option value="true">Online</option>
          <option value="false">Offline</option>
        </select>
      </div>

      {tournaments === null ? (
        <SkeletonGrid />
      ) : tournaments.length === 0 ? (
        <EmptyState icon="🏆" title="No tournaments match your filters" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t._id} t={t} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Tournaments;
