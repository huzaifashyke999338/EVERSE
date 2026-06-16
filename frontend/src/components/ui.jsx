import { tierForElo, tierColor, rankForElo, rankColor } from '../utils/elo.js';

export const Avatar = ({ src, name = '?', size = 40, ring }) => {
  const initial = (name || '?').charAt(0).toUpperCase();
  return src ? (
    <img
      src={src}
      alt={name}
      style={{ width: size, height: size }}
      className={`rounded-full object-cover ${ring ? 'ring-2 ring-neon-purple/60' : ''}`}
    />
  ) : (
    <div
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-neon-blue to-neon-purple font-bold text-white ${
        ring ? 'ring-2 ring-neon-purple/60' : ''
      }`}
    >
      {initial}
    </div>
  );
};

export const TierBadge = ({ elo }) => {
  const tier = tierForElo(elo);
  return <span className={`badge border ${tierColor(tier)}`}>{tier} · {elo}</span>;
};

// Rank name only — no raw ELO number.
export const RankBadge = ({ elo }) => {
  const rank = rankForElo(elo);
  return <span className={`badge border ${rankColor(rank)}`}>{rank}</span>;
};

export const EmptyState = ({ icon = '🗂️', title, subtitle, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
    <div className="text-5xl">{icon}</div>
    <h3 className="mt-4 text-lg font-semibold text-gray-200">{title}</h3>
    {subtitle && <p className="mt-1 max-w-sm text-sm text-gray-500">{subtitle}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Skeleton = ({ className = 'h-24 w-full' }) => (
  <div className={`skeleton ${className}`} />
);

export const SkeletonGrid = ({ count = 6 }) => (
  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: count }).map((_, i) => (
      <Skeleton key={i} className="h-40 w-full" />
    ))}
  </div>
);

export const StatusPill = ({ status }) => {
  const map = {
    upcoming: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    registration: 'bg-green-500/15 text-green-300 border-green-500/30',
    ongoing: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    completed: 'bg-gray-500/15 text-gray-300 border-gray-500/30',
    cancelled: 'bg-red-500/15 text-red-300 border-red-500/30',
  };
  return (
    <span className={`badge border capitalize ${map[status] || map.upcoming}`}>{status}</span>
  );
};

export const SectionTitle = ({ children, action }) => (
  <div className="mb-4 flex items-center justify-between">
    <h2 className="text-xl font-bold text-white">{children}</h2>
    {action}
  </div>
);
