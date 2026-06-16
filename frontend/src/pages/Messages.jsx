import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios.js';
import { Avatar, EmptyState } from '../components/ui.jsx';
import ChatWindow from '../components/ChatWindow.jsx';

const Messages = () => {
  const { type, id } = useParams();
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [teams, setTeams] = useState([]);
  const [active, setActive] = useState({ name: '' });

  useEffect(() => {
    api.get('/users/me/friends').then(({ data }) => setFriends(data)).catch(() => {});
    api.get('/teams/me/list').then(({ data }) => setTeams(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (type === 'dm') {
      const f = friends.find((x) => String(x._id) === String(id));
      if (f) setActive({ name: f.username });
      else api.get(`/users/${id}`).then(({ data }) => setActive({ name: data.username })).catch(() => {});
    } else if (type === 'team') {
      const t = teams.find((x) => String(x._id) === String(id));
      if (t) setActive({ name: t.name });
    }
  }, [type, id, friends, teams]);

  const chatProps =
    type === 'dm'
      ? { title: `Chat with ${active.name}`, scope: 'dm', historyUrl: `/messages/dm/${id}`, sendMeta: { recipient: id } }
      : type === 'team'
      ? { title: `${active.name} team chat`, scope: 'team', historyUrl: `/messages/team/${id}`, sendMeta: { team: id } }
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <div className="card h-[70vh] space-y-4 overflow-y-auto">
        <div>
          <h3 className="mb-2 text-sm font-bold uppercase text-gray-500">Friends</h3>
          {friends.length === 0 ? (
            <p className="text-xs text-gray-600">No friends yet.</p>
          ) : (
            friends.map((f) => (
              <button
                key={f._id}
                onClick={() => navigate(`/messages/dm/${f._id}`)}
                className={`flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-card ${type === 'dm' && String(id) === String(f._id) ? 'bg-card' : ''}`}
              >
                <div className="relative">
                  <Avatar src={f.avatar} name={f.username} size={34} />
                  {f.isOnline && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-green-400" />}
                </div>
                <span className="text-sm text-gray-200">{f.username}</span>
              </button>
            ))
          )}
        </div>
        <div>
          <h3 className="mb-2 text-sm font-bold uppercase text-gray-500">Teams</h3>
          {teams.map((t) => (
            <button
              key={t._id}
              onClick={() => navigate(`/messages/team/${t._id}`)}
              className={`flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-card ${type === 'team' && String(id) === String(t._id) ? 'bg-card' : ''}`}
            >
              <Avatar src={t.logo} name={t.name} size={34} />
              <span className="text-sm text-gray-200">{t.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        {chatProps ? (
          <ChatWindow key={`${type}-${id}`} {...chatProps} />
        ) : (
          <EmptyState icon="💬" title="Select a conversation" subtitle="Pick a friend or team to start chatting." />
        )}
      </div>
    </div>
  );
};

export default Messages;
