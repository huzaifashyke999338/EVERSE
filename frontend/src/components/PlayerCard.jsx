import { Link } from 'react-router-dom';
import { Avatar, TierBadge } from './ui.jsx';

const PlayerCard = ({ player, rank }) => (
  <Link to={`/profile/${player._id}`} className="card-hover flex items-center gap-4">
    {rank != null && (
      <span className="w-6 text-center font-bold text-gray-500">{rank}</span>
    )}
    <Avatar src={player.avatar} name={player.username} size={48} ring />
    <div className="min-w-0 flex-1">
      <h3 className="truncate font-bold text-white">{player.username}</h3>
      <p className="text-xs text-gray-500">
        {player.region || 'Global'} · {player.wins ?? 0}W / {player.losses ?? 0}L
      </p>
      <div className="mt-1.5">
        <TierBadge elo={player.elo} />
      </div>
    </div>
  </Link>
);

export default PlayerCard;
