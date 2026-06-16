import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/axios.js';
import PlayerCard from '../components/PlayerCard.jsx';
import TeamCard from '../components/TeamCard.jsx';
import TournamentCard from '../components/TournamentCard.jsx';
import CircleCard from '../components/CircleCard.jsx';
import { SectionTitle, EmptyState, Skeleton } from '../components/ui.jsx';

const Search = () => {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [type, setType] = useState('all');
  const [results, setResults] = useState(null);
  const [filters, setFilters] = useState({ game: '', region: '', minElo: '', maxElo: '', status: '' });

  useEffect(() => {
    setResults(null);
    const clean = Object.fromEntries(Object.entries({ q, type, ...filters }).filter(([, v]) => v !== '' && v !== 'all'));
    api.get('/search', { params: { ...clean, type } }).then(({ data }) => setResults(data)).catch(() => setResults({}));
  }, [q, type, filters]);

  const counts = results
    ? {
        all: 0,
        players: results.players?.length || 0,
        teams: results.teams?.length || 0,
        tournaments: results.tournaments?.length || 0,
        circles: results.circles?.length || 0,
      }
    : {};

  return (
    <div className="space-y-6">
      <SectionTitle>Search {q && <span className="text-neon-purple">"{q}"</span>}</SectionTitle>

      <div className="flex flex-wrap items-center gap-2">
        {['all', 'players', 'teams', 'tournaments', 'circles'].map((t) => (
          <button key={t} onClick={() => setType(t)} className={`rounded-xl px-3 py-1.5 text-sm font-semibold capitalize ${type === t ? 'bg-neon-purple/20 text-white' : 'bg-card text-gray-400'}`}>
            {t}{t !== 'all' && results ? ` (${counts[t]})` : ''}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <input className="input max-w-[140px]" placeholder="Game" value={filters.game} onChange={(e) => setFilters({ ...filters, game: e.target.value })} />
        <input className="input max-w-[140px]" placeholder="Region" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} />
        {(type === 'players' || type === 'teams') && (
          <>
            <input type="number" className="input max-w-[120px]" placeholder="Min ELO" value={filters.minElo} onChange={(e) => setFilters({ ...filters, minElo: e.target.value })} />
            <input type="number" className="input max-w-[120px]" placeholder="Max ELO" value={filters.maxElo} onChange={(e) => setFilters({ ...filters, maxElo: e.target.value })} />
          </>
        )}
      </div>

      {results === null ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <div className="space-y-8">
          {(type === 'all' || type === 'players') && results.players?.length > 0 && (
            <Section title="Players"><div className="grid gap-3 sm:grid-cols-2">{results.players.map((p) => <PlayerCard key={p._id} player={p} />)}</div></Section>
          )}
          {(type === 'all' || type === 'teams') && results.teams?.length > 0 && (
            <Section title="Teams"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{results.teams.map((t) => <TeamCard key={t._id} team={t} />)}</div></Section>
          )}
          {(type === 'all' || type === 'tournaments') && results.tournaments?.length > 0 && (
            <Section title="Tournaments"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{results.tournaments.map((t) => <TournamentCard key={t._id} t={t} />)}</div></Section>
          )}
          {(type === 'all' || type === 'circles') && results.circles?.length > 0 && (
            <Section title="Circles"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{results.circles.map((c) => <CircleCard key={c._id} circle={c} />)}</div></Section>
          )}
          {Object.values(results).every((arr) => !arr?.length) && <EmptyState icon="🔍" title="No results found" subtitle="Try a different search or filters." />}
        </div>
      )}
    </div>
  );
};

const Section = ({ title, children }) => (
  <div>
    <h3 className="mb-3 text-lg font-bold text-white">{title}</h3>
    {children}
  </div>
);

export default Search;
