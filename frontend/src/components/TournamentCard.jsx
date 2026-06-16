import { Link } from 'react-router-dom';
import { StatusPill } from './ui.jsx';
import { formatDate } from '../utils/formatDate.js';

const TournamentCard = ({ t }) => (
  <Link to={`/tournaments/${t._id}`} className="card-hover block overflow-hidden p-0">
    <div className="relative h-28 bg-gradient-to-br from-neon-blue/30 to-neon-purple/30">
      {t.banner && <img src={t.banner} alt="" className="h-full w-full object-cover" />}
      <div className="absolute left-3 top-3">
        <StatusPill status={t.status} />
      </div>
      {t.entryFee > 0 && (
        <span className="badge absolute right-3 top-3 border border-border bg-base/80 text-gray-200">
          ${t.entryFee}
        </span>
      )}
    </div>
    <div className="p-4">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <span className="rounded bg-card px-2 py-0.5">{t.game}</span>
        <span>{t.isOnline ? 'Online' : 'Offline'}</span>
        {t.region && <span>· {t.region}</span>}
      </div>
      <h3 className="mt-2 truncate font-bold text-white">{t.name}</h3>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="text-gray-400">🏆 ${t.prizePool || 0}</span>
        <span className="text-gray-500">{formatDate(t.schedule)}</span>
      </div>
    </div>
  </Link>
);

export default TournamentCard;
