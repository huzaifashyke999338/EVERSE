import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { useSocketEvent, useRoom } from '../hooks/useSocket.js';
import BracketView from '../components/BracketView.jsx';
import BracketEditor from '../components/bracket/BracketEditor.jsx';
import { Skeleton, Avatar } from '../components/ui.jsx';

const Bracket = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [tournament, setTournament] = useState(null);
  const [matches, setMatches] = useState(null);
  const [teams, setTeams] = useState([]);
  const [editing, setEditing] = useState(false);
  const [active, setActive] = useState(null); // match selected for result entry

  useRoom(`tournament:${id}`);

  const load = useCallback(async () => {
    const [tRes, mRes] = await Promise.all([
      api.get(`/tournaments/${id}`),
      api.get(`/tournaments/${id}/bracket`),
    ]);
    setTournament(tRes.data.tournament);
    setMatches(mRes.data);
    setTeams(tRes.data.registrations.filter((r) => ['approved', 'paid'].includes(r.status)).map((r) => r.team));
  }, [id]);

  useEffect(() => { load().catch(() => setMatches([])); }, [load]);

  useSocketEvent('bracket-update', load, [id]);
  useSocketEvent('score-update', load, [id]);
  useSocketEvent('match-complete', () => { load(); toast('Match completed', { icon: '✅' }); }, [id]);

  if (!tournament || matches === null) return <Skeleton className="h-96 w-full" />;

  const isOrganizer = user && (String(tournament.organizer._id || tournament.organizer) === String(user._id) || user.role === 'admin');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/tournaments/${id}`} className="text-sm text-gray-500 hover:text-neon-purple">← {tournament.name}</Link>
          <h1 className="text-2xl font-bold text-white">Bracket</h1>
          <p className="text-xs capitalize text-gray-500">{tournament.format.replace('_', ' ')} · {tournament.roundFormat}</p>
        </div>
        {isOrganizer && !tournament.bracketLocked && matches.length > 0 && (
          <button onClick={() => setEditing((e) => !e)} className="btn-ghost py-2 text-sm">
            {editing ? 'Done Editing' : 'Edit Bracket'}
          </button>
        )}
        {tournament.winner && (
          <div className="badge border border-yellow-500/30 bg-yellow-500/10 text-yellow-300">
            🏆 Champion: {tournament.winner.name}
          </div>
        )}
      </div>

      {editing && isOrganizer ? (
        <BracketEditor tournamentId={id} teams={teams} matches={matches} onSaved={() => { setEditing(false); load(); }} />
      ) : (
        <BracketView matches={matches} format={tournament.format} onMatchClick={isOrganizer && tournament.bracketLocked ? setActive : undefined} />
      )}

      {!tournament.bracketLocked && (
        <p className="text-sm text-yellow-300/80">
          ⚠️ Lock the bracket on the tournament page to start submitting results.
        </p>
      )}

      {active && isOrganizer && (
        <ResultModal match={active} tournament={tournament} onClose={() => setActive(null)} onSubmitted={() => { setActive(null); load(); }} />
      )}
    </div>
  );
};

const ResultModal = ({ match, tournament, onClose, onSubmitted }) => {
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!match.teamA || !match.teamB) return toast.error('Both teams must be set');
    setSaving(true);
    try {
      await api.post(`/matches/${match._id}/games`, { scoreA: Number(scoreA), scoreB: Number(scoreB) });
      toast.success('Game result submitted');
      onSubmitted();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="card w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-white">Submit game result</h3>
        <p className="mb-4 text-xs text-gray-500">
          {tournament.roundFormat} series · current {match.scoreA}–{match.scoreB}
        </p>
        <div className="space-y-3">
          {[['A', match.teamA, scoreA, setScoreA], ['B', match.teamB, scoreB, setScoreB]].map(([slot, team, val, setter]) => (
            <div key={slot} className="flex items-center gap-3">
              <Avatar src={team?.logo} name={team?.name || 'TBD'} size={32} />
              <span className="flex-1 text-gray-200">{team?.name || 'TBD'}</span>
              <input type="number" min={0} className="input w-20" value={val} onChange={(e) => setter(e.target.value)} />
            </div>
          ))}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={submit} disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Submit Game'}</button>
          <button onClick={onClose} className="btn-ghost">Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default Bracket;
