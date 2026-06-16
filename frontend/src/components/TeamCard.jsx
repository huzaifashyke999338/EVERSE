import { Link } from 'react-router-dom';
import { Avatar, TierBadge } from './ui.jsx';

const TeamCard = ({ team }) => (
  <Link to={`/teams/${team._id}`} className="card-hover flex items-center gap-4">
    <Avatar src={team.logo} name={team.name} size={52} />
    <div className="min-w-0 flex-1">
      <h3 className="truncate font-bold text-white">{team.name}</h3>
      <p className="text-xs text-gray-500">
        {team.game} {team.region && `· ${team.region}`} · {team.members?.length ?? 0} members
      </p>
      <div className="mt-1.5">
        <TierBadge elo={team.elo} />
      </div>
    </div>
    <div className="text-right text-xs text-gray-500">
      <div className="text-green-400">{team.wins ?? 0}W</div>
      <div className="text-red-400">{team.losses ?? 0}L</div>
    </div>
  </Link>
);

export default TeamCard;
