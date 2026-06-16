import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import { Avatar, RankBadge, SectionTitle, EmptyState, Skeleton } from '../components/ui.jsx';
import { rankForElo } from '../utils/elo.js';
import TeamCard from '../components/TeamCard.jsx';

const Stat = ({ label, value, accent, valueClass = 'text-3xl' }) => (
  <div className="card text-center">
    <p className={`font-extrabold ${valueClass} ${accent || 'text-white'}`}>{value}</p>
    <p className="mt-1 text-xs uppercase tracking-wide text-gray-500">{label}</p>
  </div>
);

const PlayerDashboard = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState(null);
  const [invites, setInvites] = useState([]);
  const [profile, setProfile] = useState(null);

  const load = async () => {
    const [t, i, p] = await Promise.all([
      api.get('/teams/me/list'),
      api.get('/teams/me/invites'),
      api.get(`/users/${user._id}`),
    ]);
    setTeams(t.data);
    setInvites(i.data);
    setProfile(p.data);
  };

  useEffect(() => {
    load().catch(() => setTeams([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user._id]);

  const respond = async (teamId, accept) => {
    await api.post(`/teams/${teamId}/respond`, { accept });
    load();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-gradient-to-r from-surface to-base p-6 sm:flex-row sm:items-center">
        <Avatar src={user.avatar} name={user.username} size={72} ring />
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white">{user.username}</h1>
          <div className="mt-1 flex items-center gap-2">
            <RankBadge elo={user.elo} />
            {!user.isVerified && (
              <span className="badge border border-yellow-500/30 text-yellow-300">Unverified email</span>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/edit-profile" className="btn-ghost">Edit Profile</Link>
          <Link to="/tournaments" className="btn-primary">Find Tournaments</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Rank" value={rankForElo(user.elo)} accent="text-neon-purple" valueClass="text-xl sm:text-2xl" />
        <Stat label="Wins" value={user.wins} accent="text-green-400" />
        <Stat label="Losses" value={user.losses} accent="text-red-400" />
        <Stat label="Badges" value={profile?.badges?.length ?? 0} accent="text-neon-cyan" />
      </div>

      {invites.length > 0 && (
        <section>
          <SectionTitle>Team invitations</SectionTitle>
          <div className="space-y-3">
            {invites.map((t) => (
              <div key={t._id} className="card flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar src={t.logo} name={t.name} size={40} />
                  <div>
                    <p className="font-semibold text-white">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.game}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => respond(t._id, true)} className="btn-primary py-1.5 text-sm">Accept</button>
                  <button onClick={() => respond(t._id, false)} className="btn-ghost py-1.5 text-sm">Decline</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle action={<Link to="/teams" className="text-sm text-neon-purple hover:underline">Manage →</Link>}>
          My teams
        </SectionTitle>
        {teams === null ? (
          <Skeleton className="h-24 w-full" />
        ) : teams.length === 0 ? (
          <EmptyState
            icon="🛡️"
            title="No teams yet"
            subtitle="Create a team or accept an invite to start competing."
            action={<Link to="/teams" className="btn-primary">Create Team</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {teams.map((t) => (
              <TeamCard key={t._id} team={t} />
            ))}
          </div>
        )}
      </section>

      {profile?.tournamentHistory?.length > 0 && (
        <section>
          <SectionTitle>Tournament history</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {profile.tournamentHistory.map((t) => (
              <Link key={t._id} to={`/tournaments/${t._id}`} className="card-hover">
                <p className="font-semibold text-white">{t.name}</p>
                <p className="text-xs capitalize text-gray-500">{t.game} · {t.status}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default PlayerDashboard;
