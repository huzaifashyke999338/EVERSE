import Registration from '../models/Registration.js';
import Tournament from '../models/Tournament.js';
import Notification from '../models/Notification.js';
import Team from '../models/Team.js';

// Promote the next waitlisted team if a slot is free.
export const promoteNextWaitlisted = async (tournamentId, io) => {
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament) return;

  const confirmed = await Registration.countDocuments({
    tournament: tournamentId,
    status: { $in: ['approved', 'paid'] },
  });
  if (confirmed >= tournament.slots) return;

  const next = await Registration.findOne({
    tournament: tournamentId,
    status: 'waitlisted',
  })
    .sort({ createdAt: 1 })
    .populate('team', 'name captain');
  if (!next) return;

  next.status = 'approved';
  if (tournament.entryFee > 0) {
    next.paymentDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000);
  } else {
    next.status = 'paid';
    next.paymentStatus = 'free';
  }
  await next.save();

  await Notification.create({
    user: next.team.captain,
    type: 'registration',
    title: `A slot opened up in ${tournament.name} — you've been approved!`,
    body: tournament.entryFee > 0 ? 'Pay within 24 hours to secure your slot.' : '',
    link: `/tournaments/${tournamentId}`,
  });
  io?.to(`tournament:${tournamentId}`).emit('tournament-update', { id: tournamentId });
  return next;
};
