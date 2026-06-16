import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { Avatar, TierBadge, SectionTitle, Skeleton, EmptyState } from '../components/ui.jsx';

const TeamDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [inviteName, setInviteName] = useState('');

  const load = () => api.get(`/teams/${id}`).then(({ data }) => setTeam(data)).catch(() => setTeam(false));
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  if (team === false) return <EmptyState icon="❓" title="Team not found" />;
  if (!team) return <Skeleton className="h-64 w-full" />;

  const isCaptain = user && String(team.captain._id) === String(user._id);
  const isMember = user && team.members.some((m) => String(m._id) === String(user._id));

  const invite = async (e) => {
    e.preventDefault();
    if (!inviteName.trim()) return;
    try {
      await api.post(`/teams/${id}/invite`, { username: inviteName.trim() });
      toast.success('Invite sent');
      setInviteName('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeMember = async (uid) => {
    await api.delete(`/teams/${id}/members/${uid}`);
    toast.success('Member removed');
    load();
  };

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="h-36 bg-gradient-to-r from-neon-blue/30 to-neon-purple/30">
          {team.banner && <img src={team.banner} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end">
          <div className="-mt-14">
            <Avatar src={team.logo} name={team.name} size={88} ring />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{team.name}</h1>
            <p className="text-sm text-gray-500">{team.game} {team.region && `· ${team.region}`}</p>
            <div className="mt-2"><TierBadge elo={team.elo} /></div>
            {team.description && <p className="mt-2 max-w-xl text-sm text-gray-400">{team.description}</p>}
          </div>
          <div className="flex gap-3 text-center text-sm">
            <div><p className="text-xl font-bold text-green-400">{team.wins}</p><p className="text-xs text-gray-500">Wins</p></div>
            <div><p className="text-xl font-bold text-red-400">{team.losses}</p><p className="text-xs text-gray-500">Losses</p></div>
          </div>
        </div>
      </div>

      {isCaptain && (
        <form onSubmit={invite} className="card flex gap-2">
          <input className="input" placeholder="Invite player by username" value={inviteName} onChange={(e) => setInviteName(e.target.value)} />
          <button className="btn-primary">Invite</button>
        </form>
      )}

      <section>
        <SectionTitle>Members ({team.members.length})</SectionTitle>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {team.members.map((m) => (
            <div key={m._id} className="card flex items-center gap-3">
              <Avatar src={m.avatar} name={m.username} size={40} />
              <div className="flex-1">
                <Link to={`/profile/${m._id}`} className="font-semibold text-white hover:underline">
                  {m.username}
                </Link>
                <p className="text-xs text-gray-500">
                  ELO {m.elo} {String(m._id) === String(team.captain._id) && '· 👑 Captain'}
                </p>
              </div>
              {isCaptain && String(m._id) !== String(team.captain._id) && (
                <button onClick={() => removeMember(m._id)} className="text-xs text-red-400 hover:underline">Remove</button>
              )}
            </div>
          ))}
        </div>
      </section>

      {isMember && (
        <Link to={`/messages/team/${id}`} className="btn-ghost inline-flex">💬 Open Team Chat</Link>
      )}

      {team.tournamentHistory?.length > 0 && (
        <section>
          <SectionTitle>Tournament history</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {team.tournamentHistory.map((t) => (
              <Link key={t._id} to={`/tournaments/${t._id}`} className="card-hover">
                <p className="font-semibold text-white">{t.name}</p>
                <p className="text-xs capitalize text-gray-500">{t.status}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default TeamDetails;
