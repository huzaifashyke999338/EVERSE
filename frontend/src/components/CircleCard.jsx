import { Link } from 'react-router-dom';
import { Users } from './icons.jsx';

// Circular "orb" card: neon gradient ring + glow around a round logo, name below.
const CircleCard = ({ circle, size = 100 }) => {
  const initial = (circle.name || '?').charAt(0).toUpperCase();
  const members = circle.members?.length ?? 0;
  const isPrivate = circle.privacy === 'private';

  return (
    <Link
      to={`/circles/${circle._id}`}
      className="group flex flex-col items-center gap-3 text-center"
    >
      <div
        className="relative transition-transform duration-300 group-hover:-translate-y-1.5"
        style={{ width: size, height: size }}
      >
        {/* outer glow */}
        <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-neon-cyan via-neon-purple to-neon-pink opacity-50 blur-[10px] transition-opacity duration-300 group-hover:opacity-90" />
        {/* gradient ring */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-neon-cyan via-neon-purple to-neon-pink p-[2.5px]">
          <div className="grid h-full w-full place-items-center overflow-hidden rounded-full bg-surface">
            {circle.logo ? (
              <img
                src={circle.logo}
                alt={circle.name}
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              <span
                className="bg-gradient-to-br from-neon-cyan to-neon-purple bg-clip-text font-black text-transparent"
                style={{ fontSize: size * 0.4 }}
              >
                {initial}
              </span>
            )}
          </div>
        </div>
        {/* members badge */}
        <span className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-base px-2 py-0.5 text-[10px] font-bold text-gray-200 shadow-lg">
          <Users size={11} className="text-neon-cyan" />
          {members}
        </span>
        {/* private lock dot */}
        {isPrivate && (
          <span
            className="absolute right-0 top-1 grid h-5 w-5 place-items-center rounded-full border border-yellow-500/40 bg-base text-[10px]"
            title="Private circle"
          >
            🔒
          </span>
        )}
      </div>

      <div className="min-w-0" style={{ maxWidth: size + 48 }}>
        <h3 className="truncate font-bold text-white transition-colors group-hover:text-neon-cyan">
          {circle.name}
        </h3>
        <p className="truncate text-xs text-gray-500">{circle.region || 'Global'}</p>
      </div>
    </Link>
  );
};

export default CircleCard;
