import MatchCard from './MatchCard.jsx';
import { EmptyState } from './ui.jsx';

// Renders matches grouped by round in horizontal columns.
const BracketView = ({ matches, onMatchClick, format = 'single_elimination' }) => {
  if (!matches?.length) {
    return <EmptyState icon="🗺️" title="No bracket yet" subtitle="The organizer hasn't generated the bracket." />;
  }

  const rounds = {};
  matches.forEach((m) => {
    rounds[m.round] = rounds[m.round] || [];
    rounds[m.round].push(m);
  });
  const roundNums = Object.keys(rounds)
    .map(Number)
    .sort((a, b) => a - b);

  const roundLabel = (r, total) => {
    if (format === 'round_robin') return `Round ${r}`;
    if (r === total) return 'Final';
    if (r === total - 1) return 'Semifinals';
    if (r === total - 2) return 'Quarterfinals';
    return `Round ${r}`;
  };

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-8" style={{ minWidth: 'min-content' }}>
        {roundNums.map((r) => (
          <div key={r} className="flex flex-col">
            <h4 className="mb-3 text-center text-sm font-bold uppercase tracking-wide text-neon-purple">
              {roundLabel(r, roundNums.length)}
            </h4>
            <div className="flex flex-1 flex-col justify-around gap-4">
              {rounds[r]
                .sort((a, b) => a.matchNumber - b.matchNumber)
                .map((m) => (
                  <MatchCard key={m._id} match={m} onClick={onMatchClick ? () => onMatchClick(m) : undefined} />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BracketView;
