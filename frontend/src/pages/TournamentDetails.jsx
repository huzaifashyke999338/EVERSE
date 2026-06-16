import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import api from '../api/axios.js';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { useSocketEvent } from '../hooks/useSocket.js';
import { Avatar, StatusPill, Skeleton, EmptyState, SectionTitle } from '../components/ui.jsx';
import { formatDateTime, countdown } from '../utils/formatDate.js';

const TournamentDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('overview');
  const [myTeams, setMyTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');

  const load = useCallback(() => {
    api.get(`/tournaments/${id}`).then(({ data }) => setData(data)).catch(() => setData(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user) api.get('/teams/me/list').then(({ data }) => setMyTeams(data.filter((t) => String(t.captain._id || t.captain) === String(user._id)))).catch(() => {});
  }, [user]);

  // handle Stripe redirect
  useEffect(() => {
    if (params.get('payment') === 'success') toast.success('Payment received! Awaiting confirmation.');
    if (params.get('payment') === 'cancel') toast.error('Payment cancelled.');
  }, [params]);

  useSocketEvent('tournament-update', (p) => { if (String(p.id) === String(id)) load(); }, [id]);
  useSocketEvent('payment-confirmed', load, [id]);

  if (data === false) return <EmptyState icon="❓" title="Tournament not found" />;
  if (!data) return <Skeleton className="h-72 w-full" />;

  const { tournament: t, registrations } = data;
  const isOrganizer = user && (String(t.organizer._id) === String(user._id) || user.role === 'admin');
  const myReg = registrations.find((r) => myTeams.some((mt) => String(mt._id) === String(r.team?._id)));
  const confirmed = registrations.filter((r) => ['approved', 'paid'].includes(r.status));

  const apply = async () => {
    if (!selectedTeam) return toast.error('Select a team');
    try {
      await api.post(`/tournaments/${id}/apply`, { teamId: selectedTeam });
      toast.success('Applied! Awaiting organizer review.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pay = async () => {
    try {
      const { data: session } = await api.post('/payments/checkout', { registrationId: myReg._id });
      window.location.href = session.url;
    } catch (err) {
      toast.error(err.message);
    }
  };

  const review = async (regId, action) => {
    try {
      await api.put(`/tournaments/registrations/${regId}`, { action });
      toast.success(`Registration ${action}d`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const generate = async () => {
    try {
      const { data: r } = await api.post(`/tournaments/${id}/seed`);
      toast.success(`Bracket generated (${r.matches} matches)`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const lock = async () => {
    await api.post(`/tournaments/${id}/lock`);
    toast.success('Bracket locked');
    load();
  };

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="relative h-44 bg-gradient-to-r from-neon-blue/30 to-neon-purple/30">
          {t.banner && <img src={t.banner} alt="" className="h-full w-full object-cover" />}
          <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
            <div>
              <StatusPill status={t.status} />
              <h1 className="mt-2 text-3xl font-extrabold text-white drop-shadow">{t.name}</h1>
              <p className="text-sm text-gray-300">{t.game} · {t.isOnline ? 'Online' : t.location || 'Offline'} {t.region && `· ${t.region}`}</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
          {[
            ['Prize Pool', `$${t.prizePool || 0}`],
            ['Entry Fee', t.entryFee > 0 ? `$${t.entryFee}` : 'Free'],
            ['Slots', `${confirmed.length}/${t.slots}`],
            ['Schedule', formatDateTime(t.schedule)],
          ].map(([k, v]) => (
            <div key={k} className="bg-surface p-4">
              <p className="text-xs uppercase text-gray-500">{k}</p>
              <p className="font-bold text-white">{v}</p>
            </div>
          ))}
        </div>
      </div>

      {/* player actions */}
      {user && !isOrganizer && (
        <div className="card">
          {myReg ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-400">Your registration status:</p>
                <p className="font-bold capitalize text-white">{myReg.status}</p>
                {myReg.status === 'approved' && myReg.paymentDeadline && t.entryFee > 0 && (
                  <p className="text-xs text-yellow-300">Pay within {countdown(myReg.paymentDeadline)}</p>
                )}
              </div>
              {myReg.status === 'approved' && t.entryFee > 0 && myReg.paymentStatus !== 'paid' && (
                <button onClick={pay} className="btn-primary">Pay ${t.entryFee} Entry</button>
              )}
              {myReg.status === 'paid' && <span className="badge border border-green-500/30 text-green-300">✓ Confirmed</span>}
            </div>
          ) : ['upcoming', 'registration'].includes(t.status) ? (
            <div className="flex flex-wrap items-center gap-3">
              <select className="input max-w-xs" value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
                <option value="">Select your team…</option>
                {myTeams.map((mt) => (
                  <option key={mt._id} value={mt._id}>{mt.name}</option>
                ))}
              </select>
              <button onClick={apply} className="btn-primary">Apply to Tournament</button>
              {myTeams.length === 0 && <span className="text-xs text-gray-500">You need to captain a team to apply.</span>}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Registration is closed.</p>
          )}
        </div>
      )}

      {/* organizer controls */}
      {isOrganizer && (
        <div className="card space-y-3">
          <h3 className="font-bold text-white">Organizer controls</h3>
          <div className="flex flex-wrap gap-2">
            <button onClick={generate} disabled={t.bracketLocked} className="btn-ghost py-2 text-sm">
              {t.seeded ? 'Regenerate Bracket' : 'Generate Bracket (ELO seed)'}
            </button>
            <Link to={`/tournaments/${id}/bracket`} className="btn-ghost py-2 text-sm">Edit / View Bracket</Link>
            {t.seeded && !t.bracketLocked && (
              <button onClick={lock} className="btn-primary py-2 text-sm">Lock Bracket</button>
            )}
            {t.bracketLocked && <span className="badge border border-green-500/30 text-green-300">🔒 Locked</span>}
          </div>
        </div>
      )}

      {/* tabs */}
      <div className="flex gap-2 border-b border-border">
        {['overview', 'teams', 'rules', isOrganizer && 'registrations'].filter(Boolean).map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className={`px-4 py-2 text-sm font-semibold capitalize ${
              tab === tb ? 'border-b-2 border-neon-purple text-white' : 'text-gray-500'
            }`}
          >
            {tb}
          </button>
        ))}
        <Link to={`/tournaments/${id}/bracket`} className="ml-auto px-4 py-2 text-sm font-semibold text-neon-purple">
          Bracket →
        </Link>
      </div>

      {tab === 'overview' && (
        <div className="card">
          <p className="whitespace-pre-wrap text-gray-300">{t.description || 'No description provided.'}</p>
          <p className="mt-4 text-sm text-gray-500">
            Organized by{' '}
            <Link to={`/profile/${t.organizer._id}`} className="text-neon-purple hover:underline">
              {t.organizer.username}
            </Link>
          </p>
        </div>
      )}

      {tab === 'rules' && (
        <div className="card whitespace-pre-wrap text-gray-300">{t.rules || 'No rules specified.'}</div>
      )}

      {tab === 'teams' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {confirmed.length === 0 ? (
            <EmptyState icon="🛡️" title="No confirmed teams yet" />
          ) : (
            confirmed.map((r) => (
              <Link key={r._id} to={`/teams/${r.team._id}`} className="card-hover flex items-center gap-3">
                <Avatar src={r.team.logo} name={r.team.name} size={40} />
                <div>
                  <p className="font-semibold text-white">{r.team.name}</p>
                  <p className="text-xs text-gray-500">ELO {r.team.elo} {r.seed && `· Seed ${r.seed}`}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === 'registrations' && isOrganizer && (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-gray-500">
              <tr><th className="px-4 py-3">Team</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Payment</th><th className="px-4 py-3">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {registrations.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-500">No applications yet</td></tr>
              ) : (
                registrations.map((r) => (
                  <tr key={r._id} className="hover:bg-card/50">
                    <td className="px-4 py-3 font-semibold text-white">{r.team?.name}</td>
                    <td className="px-4 py-3 capitalize text-gray-300">{r.status}</td>
                    <td className="px-4 py-3 capitalize text-gray-400">{r.paymentStatus}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button onClick={() => review(r._id, 'approve')} className="text-green-400 hover:underline">Approve</button>
                        <button onClick={() => review(r._id, 'waitlist')} className="text-yellow-400 hover:underline">Waitlist</button>
                        <button onClick={() => review(r._id, 'reject')} className="text-red-400 hover:underline">Reject</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TournamentDetails;
