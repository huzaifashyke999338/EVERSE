import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SectionTitle } from './ui.jsx';
import { ArrowRight } from './icons.jsx';

// Each game is a full-width animated banner. No external images, so nothing 404s.
const games = [
  { name: 'Dota 2', tag: 'MOBA', blurb: '5v5 strategy at the highest level.', from: '#c0392b', to: '#3d0d0d' },
  { name: 'CS2', tag: 'Tactical FPS', blurb: 'Clutch rounds, perfect aim, pure tactics.', from: '#f59e0b', to: '#4a2c04' },
  { name: 'League of Legends', tag: 'MOBA', blurb: 'The arena where legends are made.', from: '#0ea5e9', to: '#082f49' },
  { name: 'Valorant', tag: 'Tactical FPS', blurb: 'Gunplay meets agent abilities.', from: '#ff4655', to: '#4a1118' },
  { name: 'Fortnite', tag: 'Battle Royale', blurb: 'Build, fight, be the last one standing.', from: '#8b5cf6', to: '#1e1b4b' },
  { name: 'Apex Legends', tag: 'Battle Royale', blurb: 'Squad up. Drop in. Dominate.', from: '#e2562b', to: '#450a0a' },
  { name: 'Overwatch 2', tag: 'Hero Shooter', blurb: 'Team play, hero swaps, big plays.', from: '#f97316', to: '#431407' },
  { name: 'Rocket League', tag: 'Sports', blurb: 'Soccer, but with rocket-powered cars.', from: '#38bdf8', to: '#172554' },
  { name: 'PUBG', tag: 'Battle Royale', blurb: 'The original 100-player showdown.', from: '#eab308', to: '#3f2d06' },
  { name: 'COD: Warzone', tag: 'FPS', blurb: 'Fast, loud, and brutally competitive.', from: '#65a30d', to: '#14210a' },
  { name: 'Rainbow Six Siege', tag: 'Tactical FPS', blurb: 'Destruction-driven attack and defend.', from: '#64748b', to: '#0f172a' },
  { name: 'Mobile Legends', tag: 'MOBA', blurb: 'Mobile MOBA action, anywhere.', from: '#6366f1', to: '#1e1b4b' },
  { name: 'Free Fire', tag: 'Battle Royale', blurb: 'Fast 10-minute survival matches.', from: '#fb923c', to: '#450a0a' },
  { name: 'EA Sports FC', tag: 'Sports', blurb: 'The world game, your squad.', from: '#10b981', to: '#022c22' },
  { name: 'StarCraft II', tag: 'RTS', blurb: 'Macro, micro, and pure skill.', from: '#06b6d4', to: '#083344' },
  { name: 'Street Fighter 6', tag: 'Fighting', blurb: 'Frame-perfect 1v1 combat.', from: '#fbbf24', to: '#451a03' },
  { name: 'Tekken 8', tag: 'Fighting', blurb: 'The king of iron fist returns.', from: '#7c3aed', to: '#2e1065' },
];

const Slide = ({ g }) => (
  <div className="relative h-[26rem] w-full shrink-0 snap-center overflow-hidden sm:h-[34rem] lg:h-[38rem]">
    {/* animated gradient base */}
    <div
      className="absolute inset-0 animate-pan-bg"
      style={{
        background: `linear-gradient(120deg, ${g.from}, ${g.to}, ${g.from})`,
        backgroundSize: '200% 200%',
      }}
    />
    {/* subtle grid texture */}
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.08]"
      style={{
        backgroundImage:
          'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    />
    {/* floating monogram */}
    <span className="animate-float pointer-events-none absolute -right-8 top-1/2 -translate-y-1/2 select-none text-[20rem] font-black leading-none text-white/10 sm:text-[30rem]">
      {g.name.charAt(0)}
    </span>
    {/* moving sheen */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="animate-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent" />
    </div>
    {/* legibility gradient */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />

    {/* content */}
    <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10">
      <span className="badge w-fit border border-white/25 bg-white/10 text-[11px] uppercase tracking-wider text-white backdrop-blur-sm">
        {g.tag}
      </span>
      <h3 className="mt-3 text-4xl font-extrabold leading-none text-white drop-shadow-lg sm:text-6xl">
        {g.name}
      </h3>
      <p className="mt-3 max-w-md text-sm text-white/80 sm:text-base">{g.blurb}</p>
      <Link
        to={`/tournaments?game=${encodeURIComponent(g.name)}`}
        className="group mt-5 inline-flex w-fit items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
      >
        Browse tournaments
        <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    </div>
  </div>
);

const GamesBanner = () => {
  const trackRef = useRef(null);
  const hoverRef = useRef(false);
  const ticking = useRef(false);
  const [index, setIndex] = useState(0);

  const goTo = (i) => {
    const el = trackRef.current;
    if (!el) return;
    const clamped = (i + games.length) % games.length;
    el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
  };

  const onScroll = () => {
    if (ticking.current) return;
    ticking.current = true;
    requestAnimationFrame(() => {
      const el = trackRef.current;
      if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
      ticking.current = false;
    });
  };

  // auto-advance, paused on hover
  useEffect(() => {
    const id = setInterval(() => {
      const el = trackRef.current;
      if (!el || hoverRef.current) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % games.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const current = games[index] || games[0];

  return (
    <section>
      <SectionTitle action={<span className="text-sm text-gray-500">{games.length} titles</span>}>
        Explore games
      </SectionTitle>

      <div
        className="relative"
        onMouseEnter={() => (hoverRef.current = true)}
        onMouseLeave={() => (hoverRef.current = false)}
      >
        <div
          ref={trackRef}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl border border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {games.map((g) => (
            <Slide key={g.name} g={g} />
          ))}
        </div>

        {/* prev / next arrows */}
        <button
          onClick={() => goTo(index - 1)}
          aria-label="Previous game"
          className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition hover:bg-black/60"
        >
          <ArrowRight size={18} className="rotate-180" />
        </button>
        <button
          onClick={() => goTo(index + 1)}
          aria-label="Next game"
          className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur-md transition hover:bg-black/60"
        >
          <ArrowRight size={18} />
        </button>
      </div>

      {/* "where we are now" — current game + counter */}
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">Now showing</span>
          <span className="font-bold text-white">{current.name}</span>
          <span className="text-gray-600">·</span>
          <span className="text-gray-400">{current.tag}</span>
        </div>
        <span className="text-sm font-medium text-gray-500">
          {index + 1} <span className="text-gray-700">/ {games.length}</span>
        </span>
      </div>

      {/* dot indicators */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {games.map((g, i) => (
          <button
            key={g.name}
            onClick={() => goTo(i)}
            aria-label={`Go to ${g.name}`}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === index
                ? 'w-7 bg-gradient-to-r from-neon-blue to-neon-purple'
                : 'w-1.5 bg-border hover:bg-gray-600'
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default GamesBanner;
