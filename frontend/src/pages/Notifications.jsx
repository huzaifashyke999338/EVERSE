import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import { SectionTitle, EmptyState, Skeleton } from '../components/ui.jsx';
import { timeAgo } from '../utils/formatDate.js';

const icons = {
  team_invite: '🛡️', registration: '📝', payment: '💸', match: '⚔️',
  achievement: '🎖️', circle: '🌐', message: '💬', system: '🔔',
};

const Notifications = () => {
  const [items, setItems] = useState(null);

  const load = () => api.get('/notifications').then(({ data }) => setItems(data.notifications)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  const markAll = async () => {
    await api.put('/notifications/read-all');
    load();
  };

  const open = async (n) => {
    if (!n.read) await api.put(`/notifications/${n._id}/read`);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <SectionTitle action={<button onClick={markAll} className="text-sm text-neon-purple hover:underline">Mark all read</button>}>
        Notifications
      </SectionTitle>

      {items === null ? (
        <Skeleton className="h-40 w-full" />
      ) : items.length === 0 ? (
        <EmptyState icon="🔔" title="You're all caught up" />
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const Inner = (
              <div className={`card flex items-start gap-3 ${!n.read ? 'border-neon-purple/40' : ''}`}>
                <span className="text-xl">{icons[n.type] || '🔔'}</span>
                <div className="flex-1">
                  <p className="font-semibold text-white">{n.title}</p>
                  {n.body && <p className="text-sm text-gray-400">{n.body}</p>}
                  <p className="mt-1 text-xs text-gray-600">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && <span className="mt-1 h-2 w-2 rounded-full bg-neon-pink" />}
              </div>
            );
            return n.link ? (
              <Link key={n._id} to={n.link} onClick={() => open(n)}>{Inner}</Link>
            ) : (
              <div key={n._id} onClick={() => open(n)}>{Inner}</div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
