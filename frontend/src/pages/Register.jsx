import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell.jsx';
import useAuth from '../hooks/useAuth.js';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'player' });
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (form.username.length < 3) return 'Username must be at least 3 characters';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return 'Enter a valid email';
    if (form.password.length < 6) return 'Password must be at least 6 characters';
    return null;
  };

  const submit = async (e) => {
    e.preventDefault();
    const err = validate();
    if (err) return toast.error(err);
    setLoading(true);
    try {
      const data = await register(form);
      toast.success(data.message || 'Account created!');
      navigate('/dashboard');
    } catch (e2) {
      toast.error(e2.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create account"
      subtitle="Join the E-Verse and start competing."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-neon-purple hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Username</label>
          <input
            className="input"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            placeholder="ProGamer123"
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            className="input"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="At least 6 characters"
          />
        </div>
        <div>
          <label className="label">I am a…</label>
          <div className="grid grid-cols-2 gap-2">
            {['player', 'organizer'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setForm({ ...form, role: r })}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                  form.role === r
                    ? 'border-neon-purple bg-neon-purple/15 text-white'
                    : 'border-border bg-card text-gray-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
        <button disabled={loading} className="btn-primary w-full">
          {loading ? 'Creating…' : 'Create Account'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Register;
