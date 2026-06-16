import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios.js';
import TournamentCard from '../components/TournamentCard.jsx';
import { SkeletonGrid, EmptyState, SectionTitle } from '../components/ui.jsx';
import useAuth from '../hooks/useAuth.js';
import GamesBanner from '../components/GamesBanner.jsx';
import {
  Trophy,
  Chart,
  Card as CardIcon,
  Globe,
  Bolt,
  Medal,
  ArrowRight,
  Sparkle,
  Users,
} from '../components/icons.jsx';

const features = [
  { Icon: Trophy, title: 'Tournaments', desc: 'Create, register, and run brackets end-to-end.' },
  { Icon: Chart, title: 'ELO Ranking', desc: 'Skill-based seeding and global leaderboards.' },
  { Icon: CardIcon, title: 'Stripe Payments', desc: 'Secure entry fees with automated waitlists.' },
  { Icon: Globe, title: 'Circles', desc: 'Build communities, chat, and host events.' },
  { Icon: Bolt, title: 'Real-time', desc: 'Live brackets, scores, and chat via Socket.IO.' },
  { Icon: Medal, title: 'Achievements', desc: 'Earn badges as you climb the ranks.' },
];

const stats = [
  { Icon: Users, value: 'Players', label: 'ranked by ELO' },
  { Icon: Trophy, value: 'Brackets', label: 'run live' },
  { Icon: Bolt, value: 'Real-time', label: 'scores & chat' },
];

const Landing = () => {
  const { user } = useAuth();
  const [tournaments, setTournaments] = useState(null);

  useEffect(() => {
    api
      .get('/tournaments', { params: { status: 'registration' } })
      .then(({ data }) => setTournaments(data.slice(0, 6)))
      .catch(() => setTournaments([]));
  }, []);

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface to-base p-8 sm:p-14">
        {/* ambient glow */}
        <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full bg-neon-purple/20 blur-3xl" />
        <div className="absolute -bottom-16 left-1/4 h-72 w-72 rounded-full bg-neon-blue/20 blur-3xl" />
        {/* subtle grid texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, #000 40%, transparent 100%)',
          }}
        />

        <div className="relative max-w-2xl">
          <span className="badge border border-neon-purple/40 bg-neon-purple/10 text-neon-purple">
            <Sparkle size={13} />
            One platform. Every tournament.
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl">
            The home for{' '}
            <span className="bg-gradient-to-r from-neon-cyan via-neon-blue to-neon-purple bg-clip-text text-transparent">
              competitive esports
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-400">
            Replace WhatsApp groups, Google Forms, and manual brackets with one complete system —
            registration, payments, live brackets, ELO ranking, and community.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary group">
                Go to Dashboard
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <Link to="/register" className="btn-primary group">
                Get Started — it's free
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            )}
            <Link to="/tournaments" className="btn-ghost">Browse Tournaments</Link>
          </div>

          {/* trust / stat strip */}
          <div className="mt-10 grid max-w-lg grid-cols-3 gap-3">
            {stats.map(({ Icon, value, label }) => (
              <div
                key={value}
                className="rounded-2xl border border-border bg-base/40 px-3 py-3 backdrop-blur-sm"
              >
                <Icon size={18} className="text-neon-cyan" />
                <div className="mt-2 text-sm font-bold text-white">{value}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Explore games */}
      <GamesBanner />

      {/* Features */}
      <section>
        <SectionTitle>Everything you need to compete</SectionTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ Icon, title, desc }) => (
            <div key={title} className="card-hover group">
              <div className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-gradient-to-br from-neon-blue/15 to-neon-purple/15 text-neon-purple transition-colors group-hover:text-neon-cyan">
                <Icon size={22} />
              </div>
              <h3 className="mt-4 font-bold text-white">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Open tournaments */}
      <section>
        <SectionTitle
          action={
            <Link
              to="/tournaments"
              className="inline-flex items-center gap-1 text-sm font-medium text-neon-purple hover:text-neon-cyan"
            >
              View all
              <ArrowRight size={15} />
            </Link>
          }
        >
          Open for registration
        </SectionTitle>
        {tournaments === null ? (
          <SkeletonGrid />
        ) : tournaments.length === 0 ? (
          <EmptyState icon="🏆" title="No open tournaments" subtitle="Check back soon or create your own." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tournaments.map((t) => (
              <TournamentCard key={t._id} t={t} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Landing;
