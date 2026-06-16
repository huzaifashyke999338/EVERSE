import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import PlayerCard from '../components/PlayerCard.jsx';
import TeamCard from '../components/TeamCard.jsx';
import { SectionTitle, SkeletonGrid, EmptyState } from '../components/ui.jsx';

const Leaderboard = () => {
  const [tab, setTab] = useState('players');
  const [players, setPlayers] = useState(null);
  const [teams, setTeams] = useState(null);
  const [region, setRegion] = useState('');

  useEffect(() => {
    api.get('/users/leaderboard/players', { params: region ? { region } : {} }).then(({ data }) => setPlayers(data)).catch(() => setPlayers([]));
  }, [region]);

  useEffect(() => {
    api.get('/teams/leaderboard').then(({ data }) => setTeams(data)).catch(() => setTeams([]));
  }, []);

  return (
    <div className="space-y-6">
      <SectionTitle>Leaderboard</SectionTitle>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          {['players', 'teams'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize ${tab === t ? 'bg-neon-purple/20 text-white' : 'bg-card text-gray-400'}`}>
              {t}
            </button>
          ))}
        </div>
        {tab === 'players' && (
          <input className="input ml-auto max-w-[180px]" placeholder="Filter region" value={region} onChange={(e) => setRegion(e.target.value)} />
        )}
      </div>

      {tab === 'players' &&
        (players === null ? <SkeletonGrid /> : players.length === 0 ? <EmptyState icon="📊" title="No players ranked yet" /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {players.map((p, i) => <PlayerCard key={p._id} player={p} rank={i + 1} />)}
          </div>
        ))}

      {tab === 'teams' &&
        (teams === null ? <SkeletonGrid /> : teams.length === 0 ? <EmptyState icon="🛡️" title="No teams ranked yet" /> : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {teams.map((t) => <TeamCard key={t._id} team={t} />)}
          </div>
        ))}
    </div>
  );
};

export default Leaderboard;
