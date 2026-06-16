import { useState } from 'react';
import { DndContext, useDroppable, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import DraggableTeam from './DraggableTeam.jsx';
import { Avatar } from '../ui.jsx';
import api from '../../api/axios.js';
import toast from 'react-hot-toast';

// A droppable slot in a round-1 match (slot 'A' or 'B').
const Slot = ({ matchId, slot, team }) => {
  const { setNodeRef, isOver } = useDroppable({ id: `slot-${matchId}-${slot}`, data: { matchId, slot } });
  return (
    <div
      ref={setNodeRef}
      className={`flex h-10 items-center gap-2 rounded-lg border px-2 text-sm transition ${
        isOver ? 'border-neon-purple bg-neon-purple/10' : 'border-border bg-surface'
      }`}
    >
      {team ? (
        <>
          <Avatar src={team.logo} name={team.name} size={20} />
          <span className="truncate text-gray-200">{team.name}</span>
        </>
      ) : (
        <span className="text-gray-600">Drop team here…</span>
      )}
    </div>
  );
};

/**
 * Editable round-1 bracket. Lets the organizer drag teams into match slots,
 * then persists via PUT /tournaments/:id/bracket. Locking is handled by parent.
 */
const BracketEditor = ({ tournamentId, teams, matches, onSaved }) => {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const round1 = matches.filter((m) => m.round === 1);
  const [assignments, setAssignments] = useState(() => {
    const map = {};
    round1.forEach((m) => {
      map[m._id] = { A: m.teamA || null, B: m.teamB || null };
    });
    return map;
  });
  const [saving, setSaving] = useState(false);

  const assignedIds = new Set();
  Object.values(assignments).forEach((s) => {
    if (s.A) assignedIds.add(String(s.A._id));
    if (s.B) assignedIds.add(String(s.B._id));
  });
  const pool = teams.filter((t) => !assignedIds.has(String(t._id)));

  const handleDragEnd = (e) => {
    const { active, over } = e;
    if (!over) return;
    const team = active.data.current?.team;
    const { matchId, slot } = over.data.current || {};
    if (!team || !matchId) return;
    setAssignments((prev) => {
      const next = { ...prev };
      // remove team from any existing slot
      Object.keys(next).forEach((mid) => {
        ['A', 'B'].forEach((s) => {
          if (next[mid][s] && String(next[mid][s]._id) === String(team._id)) {
            next[mid] = { ...next[mid], [s]: null };
          }
        });
      });
      next[matchId] = { ...next[matchId], [slot]: team };
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const payload = round1.map((m) => ({
        matchId: m._id,
        teamA: assignments[m._id]?.A?._id || null,
        teamB: assignments[m._id]?.B?._id || null,
      }));
      await api.put(`/tournaments/${tournamentId}/bracket`, { matches: payload });
      toast.success('Bracket saved');
      onSaved?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <div>
          <h4 className="mb-2 text-sm font-bold text-gray-300">Team pool</h4>
          <div className="flex flex-col gap-2">
            {pool.length ? (
              pool.map((t) => <DraggableTeam key={t._id} team={t} />)
            ) : (
              <p className="text-xs text-gray-500">All teams placed.</p>
            )}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-bold text-gray-300">Round 1 matchups</h4>
            <button onClick={save} disabled={saving} className="btn-primary py-1.5 text-sm">
              {saving ? 'Saving…' : 'Save Bracket'}
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {round1
              .sort((a, b) => a.matchNumber - b.matchNumber)
              .map((m) => (
                <div key={m._id} className="rounded-xl border border-border bg-card p-3">
                  <p className="mb-2 text-xs text-gray-500">Match {m.matchNumber + 1}</p>
                  <div className="flex flex-col gap-2">
                    <Slot matchId={m._id} slot="A" team={assignments[m._id]?.A} />
                    <Slot matchId={m._id} slot="B" team={assignments[m._id]?.B} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </DndContext>
  );
};

export default BracketEditor;
