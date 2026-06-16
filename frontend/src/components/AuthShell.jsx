import { Link } from 'react-router-dom';

const AuthShell = ({ title, subtitle, children, footer }) => (
  <div className="flex min-h-screen items-center justify-center bg-base p-4">
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-neon-blue/20 blur-3xl" />
      <div className="absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-neon-purple/20 blur-3xl" />
    </div>
    <div className="relative w-full max-w-md">
      <Link to="/" className="mb-6 flex items-center justify-center gap-2">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-neon-blue to-neon-purple text-xl font-black text-white">
          E
        </span>
        <span className="text-2xl font-extrabold text-white">E-Verse</span>
      </Link>
      <div className="card border-border/80 shadow-glow">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
      {footer && <p className="mt-5 text-center text-sm text-gray-500">{footer}</p>}
    </div>
  </div>
);

export default AuthShell;
