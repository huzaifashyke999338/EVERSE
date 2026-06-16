import { Avatar } from './ui.jsx';

// Compact match display used inside the bracket and tournament pages.
const TeamRow = ({ team, score, winner }) => (
  <div
    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 ${
      winner ? 'bg-neon-purple/15' : ''
    }`}
  >
    <div className="flex min-w-0 items-center gap-2">
      <Avatar src={team?.logo} name={team?.name || 'TBD'} size={22} />
      <span className={`truncate text-sm ${winner ? 'font-bold text-white' : 'text-gray-300'}`}>
        {team?.name || 'TBD'}
      </span>
    </div>
    <span className={`text-sm font-mono ${winner ? 'text-neon-cyan' : 'text-gray-500'}`}>{score}</span>
  </div>
);

const MatchCard = ({ match, onClick }) => {
  const aWins = match.winner && String(match.winner._id || match.winner) === String(match.teamA?._id);
  const bWins = match.winner && String(match.winner._id || match.winner) === String(match.teamB?._id);
  return (
    <div
      onClick={onClick}
      className={`w-56 overflow-hidden rounded-xl border border-border bg-card ${
        onClick ? 'cursor-pointer hover:border-neon-purple/60' : ''
      }`}
    >
      <div className="flex items-center justify-between bg-surface px-2.5 py-1 text-[10px] uppercase tracking-wide text-gray-500">
        <span>R{match.round} · M{match.matchNumber + 1}</span>
        <span className="capitalize">{match.status}</span>
      </div>
      <TeamRow team={match.teamA} score={match.scoreA} winner={aWins} />
      <div className="h-px bg-border" />
      <TeamRow team={match.teamB} score={match.scoreB} winner={bWins} />
    </div>
  );
};

export default MatchCard;
