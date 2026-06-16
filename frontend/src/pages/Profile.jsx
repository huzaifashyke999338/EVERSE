import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { Avatar, TierBadge, SectionTitle, EmptyState, Skeleton } from '../components/ui.jsx';
import { timeAgo } from '../utils/formatDate.js';

const Profile = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [isFriend, setIsFriend] = useState(false);

  useEffect(() => {
    setProfile(null);
    api.get(`/users/${id}`).then(({ data }) => {
      setProfile(data);
      if (user) setIsFriend(data.friends?.some((f) => String(f) === String(user._id)));
    }).catch(() => setProfile(false));
    api.get(`/users/${id}/matches`).then(({ data }) => setMatches(data)).catch(() => {});
  }, [id, user]);

  const toggleFriend = async () => {
    const { data } = await api.post(`/users/${id}/friend`);
    setIsFriend(data.friend);
    toast.success(data.friend ? 'Friend added' : 'Friend removed');
  };

  if (profile === false) return <EmptyState icon="❓" title="User not found" />;
  if (!profile) return <Skeleton className="h-64 w-full" />;

  const self = user && String(user._id) === String(id);

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="h-40 bg-gradient-to-r from-neon-blue/30 to-neon-purple/30">
          {profile.banner && <img src={profile.banner} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end">
          <div className="-mt-16">
            <Avatar src={profile.avatar} name={profile.username} size={96} ring />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{profile.username}</h1>
            {profile.gamerTag && <p className="text-sm text-neon-cyan">@{profile.gamerTag}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <TierBadge elo={profile.elo} />
              <span className="badge border border-border capitalize text-gray-400">{profile.role}</span>
              {profile.region && <span className="text-xs text-gray-500">📍 {profile.region}</span>}
            </div>
            {profile.bio && <p className="mt-2 max-w-xl text-sm text-gray-400">{profile.bio}</p>}
          </div>
          <div className="flex gap-2">
            {self ? (
              <Link to="/edit-profile" className="btn-ghost">Edit Profile</Link>
            ) : user ? (
              <>
                <button onClick={toggleFriend} className={isFriend ? 'btn-ghost' : 'btn-primary'}>
                  {isFriend ? 'Friends ✓' : '+ Add Friend'}
                </button>
                <Link to={`/messages/dm/${id}`} className="btn-ghost">Message</Link>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Stat label="ELO" value={profile.elo} accent="text-neon-purple" />
        <Stat label="Wins" value={profile.wins} accent="text-green-400" />
        <Stat label="Losses" value={profile.losses} accent="text-red-400" />
      </div>

      {profile.badges?.length > 0 && (
        <section>
          <SectionTitle>Achievements</SectionTitle>
          <div className="flex flex-wrap gap-3">
            {profile.badges.map((b) => (
              <div key={b._id} className="card flex items-center gap-3">
                <span className="text-2xl">{b.icon}</span>
                <div>
                  <p className="font-semibold text-white">{b.title}</p>
                  <p className="text-xs text-gray-500">{b.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionTitle>Teams</SectionTitle>
          {profile.teams?.length ? (
            <div className="space-y-2">
              {profile.teams.map((t) => (
                <Link key={t._id} to={`/teams/${t._id}`} className="card-hover flex items-center gap-3">
                  <Avatar src={t.logo} name={t.name} size={36} />
                  <span className="font-semibold text-white">{t.name}</span>
                  <span className="ml-auto text-xs text-gray-500">ELO {t.elo}</span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState icon="🛡️" title="No teams" />
          )}
        </section>

        <section>
          <SectionTitle>Recent matches</SectionTitle>
          {matches.length ? (
            <div className="space-y-2">
              {matches.slice(0, 8).map((m) => {
                const won = profile.teams?.some((t) => String(t._id) === String(m.winner?._id));
                return (
                  <div key={m._id} className="card flex items-center justify-between text-sm">
                    <span className="text-gray-300">
                      {m.teamA?.name} vs {m.teamB?.name}
                    </span>
                    <span className={won ? 'text-green-400' : 'text-red-400'}>
                      {m.scoreA}–{m.scoreB} {won ? 'W' : 'L'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="⚔️" title="No matches yet" />
          )}
        </section>
      </div>
    </div>
  );
};

const Stat = ({ label, value, accent }) => (
  <div className="card text-center">
    <p className={`text-3xl font-extrabold ${accent}`}>{value}</p>
    <p className="mt-1 text-xs uppercase text-gray-500">{label}</p>
  </div>
);

export default Profile;
