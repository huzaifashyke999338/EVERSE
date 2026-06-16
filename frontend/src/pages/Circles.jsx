import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import CircleCard from '../components/CircleCard.jsx';
import { SectionTitle, EmptyState, SkeletonGrid } from '../components/ui.jsx';

const Circles = () => {
  const { user } = useAuth();
  const [circles, setCircles] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', region: '', privacy: 'public', gameTags: '' });

  const load = () => api.get('/circles').then(({ data }) => setCircles(data)).catch(() => setCircles([]));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    if (!form.name) return toast.error('Circle name required');
    try {
      const { data } = await api.post('/circles', {
        ...form,
        gameTags: form.gameTags.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Circle created!');
      window.location.href = `/circles/${data._id}`;
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        action={user && <button onClick={() => setShowForm((s) => !s)} className="btn-primary py-2 text-sm">{showForm ? 'Cancel' : '+ Create Circle'}</button>}
      >
        Circles
      </SectionTitle>

      {showForm && (
        <form onSubmit={create} className="card grid gap-4 sm:grid-cols-2">
          <input className="input" placeholder="Circle name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
          <input className="input" placeholder="Game tags (comma separated)" value={form.gameTags} onChange={(e) => setForm({ ...form, gameTags: e.target.value })} />
          <select className="input" value={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.value })}>
            <option value="public">Public</option>
            <option value="private">Private</option>
          </select>
          <input className="input sm:col-span-2" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button className="btn-primary sm:col-span-2">Create Circle</button>
        </form>
      )}

      {circles === null ? (
        <SkeletonGrid />
      ) : circles.length === 0 ? (
        <EmptyState icon="🌐" title="No circles yet" subtitle="Create the first community." />
      ) : (
        (() => {
          const sorted = [...circles].sort(
            (a, b) => (b.members?.length ?? 0) - (a.members?.length ?? 0)
          );
          const featured = sorted.slice(0, 5);
          return (
            <div className="space-y-10">
              {/* Featured circles — top 5 by member count */}
              <section>
                <SectionTitle>⭐ Featured Circles</SectionTitle>
                <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
                  {featured.map((c) => (
                    <CircleCard key={c._id} circle={c} size={120} />
                  ))}
                </div>
              </section>

              {/* Neon banner */}
              <section className="relative overflow-hidden rounded-3xl border border-border">
                <div
                  className="absolute inset-0 animate-pan-bg opacity-90"
                  style={{
                    background:
                      'linear-gradient(120deg, #3b82f6, #8b5cf6, #ec4899, #8b5cf6, #3b82f6)',
                    backgroundSize: '200% 200%',
                  }}
                />
                <div className="absolute inset-0 bg-base/40" />
                <div className="relative flex flex-col items-start gap-3 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
                  <div>
                    <h3 className="text-2xl font-extrabold text-white drop-shadow">
                      Find your crew. Build your community.
                    </h3>
                    <p className="mt-1 max-w-lg text-sm text-white/85">
                      Join a circle to chat, run private tournaments, and climb a shared leaderboard.
                    </p>
                  </div>
                  {user && (
                    <button
                      onClick={() => setShowForm(true)}
                      className="shrink-0 rounded-xl bg-white/15 px-5 py-2.5 font-semibold text-white backdrop-blur-md transition hover:bg-white/25"
                    >
                      + Start a Circle
                    </button>
                  )}
                </div>
              </section>

              {/* Popular circles — all circles */}
              <section>
                <SectionTitle>🔥 Popular Circles</SectionTitle>
                <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {sorted.map((c) => (
                    <CircleCard key={c._id} circle={c} size={100} />
                  ))}
                </div>
              </section>
            </div>
          );
        })()
      )}
    </div>
  );
};

export default Circles;
