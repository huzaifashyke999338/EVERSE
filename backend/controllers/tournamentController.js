import asyncHandler from 'express-async-handler';
import Tournament from '../models/Tournament.js';
import Registration from '../models/Registration.js';
import Team from '../models/Team.js';
import Match from '../models/Match.js';
import Circle from '../models/Circle.js';
import Notification from '../models/Notification.js';
import { generateSingleElimination, generateRoundRobin } from '../utils/bracket.js';

const isOrganizer = (tournament, user) =>
  String(tournament.organizer) === String(user._id) || user.role === 'admin';

// @route POST /api/tournaments
// Fields a client is allowed to set when creating/updating a tournament.
// State fields (winner, seeded, bracketLocked, approvedTeams) are managed server-side only.
const CREATABLE_FIELDS = [
  'name', 'game', 'banner', 'description', 'rules', 'slots', 'format', 'roundFormat',
  'entryFee', 'prizePool', 'schedule', 'region', 'isOnline', 'location', 'circle',
];

// Statuses an organizer may set manually. 'ongoing' is set by seeding,
// 'completed' is set by the match-completion flow.
const MANUAL_STATUSES = ['upcoming', 'registration', 'cancelled'];

export const createTournament = asyncHandler(async (req, res) => {
  const body = req.body;
  if (!body.name || !body.game || !body.slots) {
    res.status(400);
    throw new Error('Name, game and slots are required');
  }

  const data = { organizer: req.user._id, status: 'registration' };
  CREATABLE_FIELDS.forEach((f) => {
    if (body[f] !== undefined) data[f] = body[f];
  });
  if (body.status !== undefined) {
    if (!MANUAL_STATUSES.includes(body.status)) {
      res.status(400);
      throw new Error('Invalid initial status');
    }
    data.status = body.status;
  }

  const tournament = await Tournament.create(data);
  if (body.circle) {
    await Circle.findByIdAndUpdate(body.circle, { $addToSet: { tournaments: tournament._id } });
  }
  res.status(201).json(tournament);
});

// @route GET /api/tournaments  (with filters)
export const listTournaments = asyncHandler(async (req, res) => {
  const { game, region, status, online, circle } = req.query;
  const filter = {};
  if (game) filter.game = game;
  if (region) filter.region = region;
  if (status) filter.status = status;
  if (online !== undefined) filter.isOnline = online === 'true';
  if (circle) filter.circle = circle;
  const tournaments = await Tournament.find(filter)
    .populate('organizer', 'username avatar')
    .populate('circle', 'name logo')
    .sort({ schedule: 1, createdAt: -1 })
    .limit(100);
  res.json(tournaments);
});

// @route GET /api/tournaments/:id
export const getTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id)
    .populate('organizer', 'username avatar')
    .populate('circle', 'name logo')
    .populate('winner', 'name logo');
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  const registrations = await Registration.find({ tournament: tournament._id }).populate(
    'team',
    'name logo elo'
  );
  res.json({ tournament, registrations });
});

// @route PUT /api/tournaments/:id
export const updateTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  if (!isOrganizer(tournament, req.user)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  const editable = [
    'name', 'game', 'banner', 'description', 'rules', 'slots', 'format', 'roundFormat',
    'entryFee', 'prizePool', 'schedule', 'region', 'isOnline', 'location',
  ];
  editable.forEach((f) => {
    if (req.body[f] !== undefined) tournament[f] = req.body[f];
  });

  // Status can only be moved between organizer-controllable states;
  // 'ongoing'/'completed' are driven by seeding and match results.
  if (req.body.status !== undefined && req.body.status !== tournament.status) {
    if (!MANUAL_STATUSES.includes(req.body.status)) {
      res.status(400);
      throw new Error(`Status '${req.body.status}' cannot be set manually`);
    }
    tournament.status = req.body.status;
  }

  await tournament.save();
  req.app.get('io').to(`tournament:${tournament._id}`).emit('tournament-update', { id: tournament._id });
  res.json(tournament);
});

// @route GET /api/tournaments/me/organized
export const myTournaments = asyncHandler(async (req, res) => {
  const tournaments = await Tournament.find({ organizer: req.user._id }).sort({ createdAt: -1 });
  res.json(tournaments);
});

// ---------- Registration ----------

// @route POST /api/tournaments/:id/apply  { teamId }
export const applyToTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  if (!['upcoming', 'registration'].includes(tournament.status)) {
    res.status(400);
    throw new Error('Registration is closed for this tournament');
  }
  const team = await Team.findById(req.body.teamId);
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  if (String(team.captain) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the team captain can apply');
  }

  const existing = await Registration.findOne({ tournament: tournament._id, team: team._id });
  if (existing) {
    res.status(400);
    throw new Error('Team already applied');
  }

  const reg = await Registration.create({
    tournament: tournament._id,
    team: team._id,
    status: 'applied',
    paymentStatus: tournament.entryFee > 0 ? 'unpaid' : 'free',
  });

  await Notification.create({
    user: tournament.organizer,
    type: 'registration',
    title: `${team.name} applied to ${tournament.name}`,
    link: `/tournaments/${tournament._id}`,
  });
  res.status(201).json(reg);
});

// Helper: count teams that hold a confirmed slot (approved/paid)
const confirmedCount = (tournamentId) =>
  Registration.countDocuments({
    tournament: tournamentId,
    status: { $in: ['approved', 'paid'] },
  });

// @route PUT /api/tournaments/registrations/:regId  { action: approve|reject|waitlist }
export const reviewRegistration = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.regId).populate('team', 'name captain');
  if (!reg) {
    res.status(404);
    throw new Error('Registration not found');
  }
  const tournament = await Tournament.findById(reg.tournament);
  if (!isOrganizer(tournament, req.user)) {
    res.status(403);
    throw new Error('Not authorized');
  }

  const { action } = req.body;
  const io = req.app.get('io');

  // A paid registration is final — it can't be re-reviewed without a refund flow.
  if (reg.status === 'paid' && reg.paymentStatus === 'paid') {
    res.status(400);
    throw new Error('Cannot change a paid registration');
  }

  if (action === 'approve') {
    // Only pending applications or waitlisted teams can be approved.
    if (!['applied', 'waitlisted'].includes(reg.status)) {
      res.status(400);
      throw new Error(`Cannot approve a registration that is '${reg.status}'`);
    }
    const taken = await confirmedCount(tournament._id);
    if (taken >= tournament.slots) {
      res.status(400);
      throw new Error('No slots available');
    }
    reg.status = 'approved';
    if (tournament.entryFee > 0) {
      reg.paymentDeadline = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h
    } else {
      reg.status = 'paid';
      reg.paymentStatus = 'free';
    }
  } else if (action === 'reject') {
    reg.status = 'rejected';
  } else if (action === 'waitlist') {
    reg.status = 'waitlisted';
  } else {
    res.status(400);
    throw new Error('Invalid action');
  }
  await reg.save();

  await Notification.create({
    user: reg.team.captain,
    type: 'registration',
    title: `Your registration for ${tournament.name} was ${reg.status}`,
    body:
      reg.status === 'approved' && tournament.entryFee > 0
        ? 'Pay the entry fee within 24 hours to secure your slot.'
        : '',
    link: `/tournaments/${tournament._id}`,
  });
  io.to(`tournament:${tournament._id}`).emit('tournament-update', { id: tournament._id });
  res.json(reg);
});

// @route DELETE /api/tournaments/registrations/:regId  (team withdraws)
export const withdrawRegistration = asyncHandler(async (req, res) => {
  const reg = await Registration.findById(req.params.regId).populate('team', 'captain');
  if (!reg) {
    res.status(404);
    throw new Error('Registration not found');
  }
  if (String(reg.team.captain) !== String(req.user._id) && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }
  await reg.deleteOne();
  res.json({ message: 'Withdrawn' });
});

// ---------- Bracket ----------

// @route POST /api/tournaments/:id/seed  (ELO-based seeding + bracket generation)
export const generateBracket = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  if (!isOrganizer(tournament, req.user)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  if (tournament.bracketLocked) {
    res.status(400);
    throw new Error('Bracket is locked and cannot be regenerated');
  }

  // Clear any existing matches
  await Match.deleteMany({ tournament: tournament._id });

  // Confirmed teams ordered by ELO desc => seed order
  const regs = await Registration.find({
    tournament: tournament._id,
    status: { $in: ['approved', 'paid'] },
  }).populate('team', 'name elo');

  if (regs.length < 2) {
    res.status(400);
    throw new Error('Need at least 2 confirmed teams to generate a bracket');
  }

  const sorted = regs.sort((a, b) => (b.team.elo || 0) - (a.team.elo || 0));
  const seeds = sorted.map((r) => r.team._id);

  // store seed numbers on registrations
  await Promise.all(sorted.map((r, i) => Registration.findByIdAndUpdate(r._id, { seed: i + 1 })));

  let matches;
  if (tournament.format === 'round_robin') {
    matches = await generateRoundRobin(tournament._id, seeds);
  } else {
    matches = await generateSingleElimination(tournament._id, seeds);
  }

  tournament.seeded = true;
  tournament.status = 'ongoing';
  tournament.approvedTeams = seeds;
  await tournament.save();

  req.app.get('io').to(`tournament:${tournament._id}`).emit('bracket-update', { id: tournament._id });
  res.json({ message: 'Bracket generated', matches: matches.length });
});

// @route GET /api/tournaments/:id/bracket  (public)
export const getBracket = asyncHandler(async (req, res) => {
  const matches = await Match.find({ tournament: req.params.id })
    .populate('teamA teamB winner', 'name logo elo')
    .sort({ round: 1, matchNumber: 1 });
  res.json(matches);
});

// @route PUT /api/tournaments/:id/bracket  (manual edit before lock)  { matches: [{matchId, teamA, teamB}] }
export const editBracket = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  if (!isOrganizer(tournament, req.user)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  if (tournament.bracketLocked) {
    res.status(400);
    throw new Error('Bracket is locked');
  }
  for (const m of req.body.matches || []) {
    await Match.findByIdAndUpdate(m.matchId, {
      ...(m.teamA !== undefined && { teamA: m.teamA || null }),
      ...(m.teamB !== undefined && { teamB: m.teamB || null }),
    });
  }
  req.app.get('io').to(`tournament:${tournament._id}`).emit('bracket-update', { id: tournament._id });
  res.json({ message: 'Bracket updated' });
});

// @route POST /api/tournaments/:id/lock
export const lockBracket = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  if (!isOrganizer(tournament, req.user)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  tournament.bracketLocked = true;
  await tournament.save();
  req.app.get('io').to(`tournament:${tournament._id}`).emit('bracket-update', { id: tournament._id });
  res.json({ message: 'Bracket locked' });
});
