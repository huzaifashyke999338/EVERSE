import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { Avatar, SectionTitle, Skeleton, EmptyState, TierBadge } from '../components/ui.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import TournamentCard from '../components/TournamentCard.jsx';

const CircleDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [circle, setCircle] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [tab, setTab] = useState('about');

  const load = () => api.get(`/circles/${id}`).then(({ data }) => setCircle(data)).catch(() => setCircle(false));
  useEffect(() => {
    load();
    api.get(`/circles/${id}/leaderboard`).then(({ data }) => setLeaderboard(data)).catch(() => {});
  }, [id]); // eslint-disable-line

  if (circle === false) return <EmptyState icon="❓" title="Circle not found" />;
  if (!circle) return <Skeleton className="h-64 w-full" />;

  const isMember = user && circle.members.some((m) => String(m._id) === String(user._id));
  const isOwner = user && String(circle.owner._id) === String(user._id);
  const isOwnerOrMod = user && (isOwner || circle.moderators.some((m) => String(m._id) === String(user._id)));

  const join = async () => {
    try {
      const { data } = await api.post(`/circles/${id}/join`);
      toast.success(data.message);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete "${circle.name}"? This permanently removes the circle and its chat. This cannot be undone.`)) return;
    try {
      const { data } = await api.delete(`/circles/${id}`);
      toast.success(data.message);
      navigate('/circles');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const tabs = ['about', 'leaderboard', 'tournaments', isMember && 'chat', isMember && 'announcements'].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="h-32 bg-gradient-to-r from-neon-purple/30 to-neon-pink/30">
          {circle.banner && <img src={circle.banner} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-end">
          <div className="-mt-12"><Avatar src={circle.logo} name={circle.name} size={80} ring /></div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-white">{circle.name}</h1>
            <p className="text-sm text-gray-500">{circle.members.length} members · {circle.region || 'Global'} · {circle.privacy}</p>
            {circle.description && <p className="mt-1 max-w-xl text-sm text-gray-400">{circle.description}</p>}
          </div>
          <div className="flex items-center gap-2">
            {user && !isMember && <button onClick={join} className="btn-primary">Join Circle</button>}
            {isMember && <span className="badge border border-green-500/30 text-green-300">✓ Member</span>}
            {isOwner && (
              <button onClick={remove} className="btn-danger">Delete</button>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-border">
        {tabs.map((tb) => (
          <button key={tb} onClick={() => setTab(tb)} className={`px-4 py-2 text-sm font-semibold capitalize ${tab === tb ? 'border-b-2 border-neon-purple text-white' : 'text-gray-500'}`}>
            {tb}
          </button>
        ))}
      </div>

      {tab === 'about' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card">
            <h3 className="mb-3 font-bold text-white">Members</h3>
            <div className="space-y-2">
              {circle.members.map((m) => (
                <Link key={m._id} to={`/profile/${m._id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-card">
                  <Avatar src={m.avatar} name={m.username} size={32} />
                  <span className="text-gray-200">{m.username}</span>
                  {String(m._id) === String(circle.owner._id) && <span className="ml-auto text-xs text-yellow-300">👑 Owner</span>}
                </Link>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="mb-3 font-bold text-white">Game tags</h3>
            <div className="flex flex-wrap gap-2">
              {circle.gameTags?.length ? circle.gameTags.map((g) => (
                <span key={g} className="badge border border-border text-gray-300">{g}</span>
              )) : <p className="text-sm text-gray-500">None</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'leaderboard' && (
        <div className="space-y-2">
          {leaderboard.map((m, i) => (
            <Link key={m._id} to={`/profile/${m._id}`} className="card-hover flex items-center gap-3">
              <span className="w-6 text-center font-bold text-gray-500">{i + 1}</span>
              <Avatar src={m.avatar} name={m.username} size={36} />
              <span className="flex-1 font-semibold text-white">{m.username}</span>
              <TierBadge elo={m.elo} />
            </Link>
          ))}
        </div>
      )}

      {tab === 'tournaments' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {circle.tournaments?.length ? circle.tournaments.map((t) => <TournamentCard key={t._id} t={t} />) : <EmptyState icon="🏆" title="No circle tournaments yet" />}
        </div>
      )}

      {tab === 'chat' && isMember && (
        <ChatWindow title={`${circle.name} chat`} scope="circle" historyUrl={`/messages/circle/${id}`} sendMeta={{ circle: id }} />
      )}

      {tab === 'announcements' && isMember && (
        <ChatWindow
          title="📢 Announcements"
          scope="announcement"
          historyUrl={`/messages/circle/${id}?announcement=true`}
          sendMeta={{ circle: id }}
          readOnly={!isOwnerOrMod}
        />
      )}
    </div>
  );
};

export default CircleDetails;
