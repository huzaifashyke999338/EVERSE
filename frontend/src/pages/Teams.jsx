import { useEffect, useState } from 'react';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import TeamCard from '../components/TeamCard.jsx';
import { SectionTitle, EmptyState, SkeletonGrid } from '../components/ui.jsx';

const Teams = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', game: '', region: '', description: '' });
  const [filters, setFilters] = useState({ game: '', region: '' });

  const load = () => {
    api.get('/teams', { params: filters }).then(({ data }) => setTeams(data)).catch(() => setTeams([]));
  };

  useEffect(load, [filters.game, filters.region]); // eslint-disable-line

  const create = async (e) => {
    e.preventDefault();
    if (!form.name || !form.game) return toast.error('Name and game required');
    try {
      const { data } = await api.post('/teams', form);
      toast.success('Team created!');
      setShowForm(false);
      setForm({ name: '', game: '', region: '', description: '' });
      window.location.href = `/teams/${data._id}`;
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <SectionTitle
        action={
          user && (
            <button onClick={() => setShowForm((s) => !s)} className="btn-primary py-2 text-sm">
              {showForm ? 'Cancel' : '+ Create Team'}
            </button>
          )
        }
      >
        Teams
      </SectionTitle>

      {showForm && (
        <form onSubmit={create} className="card grid gap-4 sm:grid-cols-2">
          <input className="input" placeholder="Team name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Game" value={form.game} onChange={(e) => setForm({ ...form, game: e.target.value })} />
          <input className="input" placeholder="Region" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
          <input className="input" placeholder="Short description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button className="btn-primary sm:col-span-2">Create Team</button>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <input className="input max-w-[200px]" placeholder="Filter game" value={filters.game} onChange={(e) => setFilters({ ...filters, game: e.target.value })} />
        <input className="input max-w-[200px]" placeholder="Filter region" value={filters.region} onChange={(e) => setFilters({ ...filters, region: e.target.value })} />
      </div>

      {teams === null ? (
        <SkeletonGrid />
      ) : teams.length === 0 ? (
        <EmptyState icon="🛡️" title="No teams found" subtitle="Be the first to create one." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <TeamCard key={t._id} team={t} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Teams;
