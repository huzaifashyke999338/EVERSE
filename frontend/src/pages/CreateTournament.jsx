import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios.js';

const CreateTournament = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', game: '', description: '', rules: '',
    slots: 8, format: 'single_elimination', roundFormat: 'Bo1',
    entryFee: 0, prizePool: 0, region: '', isOnline: true, location: '', schedule: '',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.game) return toast.error('Name and game are required');
    if (form.slots < 2) return toast.error('At least 2 slots required');
    setSaving(true);
    try {
      const { data } = await api.post('/tournaments', {
        ...form,
        slots: Number(form.slots),
        entryFee: Number(form.entryFee),
        prizePool: Number(form.prizePool),
        schedule: form.schedule || undefined,
      });
      toast.success('Tournament created!');
      navigate(`/tournaments/${data._id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-bold text-white">Create Tournament</h1>
      <form onSubmit={submit} className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Tournament name</label>
            <input className="input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label className="label">Game</label>
            <input className="input" value={form.game} onChange={(e) => set('game', e.target.value)} />
          </div>
          <div>
            <label className="label">Region</label>
            <input className="input" value={form.region} onChange={(e) => set('region', e.target.value)} />
          </div>
          <div>
            <label className="label">Slots</label>
            <input type="number" min={2} className="input" value={form.slots} onChange={(e) => set('slots', e.target.value)} />
          </div>
          <div>
            <label className="label">Format</label>
            <select className="input" value={form.format} onChange={(e) => set('format', e.target.value)}>
              <option value="single_elimination">Single Elimination</option>
              <option value="round_robin">Round Robin</option>
            </select>
          </div>
          <div>
            <label className="label">Round format</label>
            <select className="input" value={form.roundFormat} onChange={(e) => set('roundFormat', e.target.value)}>
              <option>Bo1</option><option>Bo3</option><option>Bo5</option>
            </select>
          </div>
          <div>
            <label className="label">Schedule</label>
            <input type="datetime-local" className="input" value={form.schedule} onChange={(e) => set('schedule', e.target.value)} />
          </div>
          <div>
            <label className="label">Entry fee ($)</label>
            <input type="number" min={0} className="input" value={form.entryFee} onChange={(e) => set('entryFee', e.target.value)} />
          </div>
          <div>
            <label className="label">Prize pool ($)</label>
            <input type="number" min={0} className="input" value={form.prizePool} onChange={(e) => set('prizePool', e.target.value)} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-400">
            <input type="checkbox" checked={form.isOnline} onChange={(e) => set('isOnline', e.target.checked)} />
            Online tournament
          </label>
        </div>
        {!form.isOnline && (
          <div>
            <label className="label">Venue / location</label>
            <input className="input" value={form.location} onChange={(e) => set('location', e.target.value)} />
          </div>
        )}

        <div>
          <label className="label">Description</label>
          <textarea className="input min-h-[80px]" value={form.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div>
          <label className="label">Rules</label>
          <textarea className="input min-h-[80px]" value={form.rules} onChange={(e) => set('rules', e.target.value)} />
        </div>

        <button disabled={saving} className="btn-primary w-full">
          {saving ? 'Creating…' : 'Create Tournament'}
        </button>
      </form>
    </div>
  );
};

export default CreateTournament;
