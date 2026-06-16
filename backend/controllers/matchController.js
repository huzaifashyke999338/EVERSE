import asyncHandler from 'express-async-handler';
import Match from '../models/Match.js';
import Game from '../models/Game.js';
import Tournament from '../models/Tournament.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import Registration from '../models/Registration.js';
import Notification from '../models/Notification.js';
import FeedPost from '../models/FeedPost.js';
import { computeMatchElo } from '../utils/elo.js';
import { recomputeTeamElo } from './teamController.js';
import {
  checkAchievementsForMatch,
  awardTournamentWinner,
  awardTournamentCompletion,
  awardMvp,
} from '../utils/achievements.js';

const gamesToWin = { Bo1: 1, Bo3: 2, Bo5: 3 };

const ensureOrganizer = async (match, user) => {
  const tournament = await Tournament.findById(match.tournament);
  if (!tournament) throw Object.assign(new Error('Tournament not found'), { status: 404 });
  if (String(tournament.organizer) !== String(user._id) && user.role !== 'admin') {
    throw Object.assign(new Error('Not authorized'), { status: 403 });
  }
  return tournament;
};

// @route GET /api/matches/:id
export const getMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('teamA teamB winner', 'name logo elo')
    .populate('games');
  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }
  res.json(match);
});

// @route POST /api/matches/:id/games  { scoreA, scoreB, mvp? }
// Submits one game in the Bo-series. Auto-detects series winner.
export const submitGame = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) {
    res.status(404);
    throw new Error('Match not found');
  }
  if (match.status === 'completed') {
    res.status(400);
    throw new Error('Match is already completed');
  }
  const tournament = await ensureOrganizer(match, req.user);
  if (!match.teamA || !match.teamB) {
    res.status(400);
    throw new Error('Both teams must be set before submitting results');
  }

  const { scoreA = 0, scoreB = 0, mvp } = req.body;
  if (scoreA === scoreB) {
    res.status(400);
    throw new Error('A game cannot end in a tie — one team must have the higher score');
  }
  const gameNumber = match.games.length + 1;
  const target = gamesToWin[tournament.roundFormat] || 1;

  const gameWinner = scoreA > scoreB ? match.teamA : match.teamB;
  const game = await Game.create({
    match: match._id,
    gameNumber,
    teamA: match.teamA,
    teamB: match.teamB,
    scoreA,
    scoreB,
    winner: gameWinner,
    mvp: mvp || undefined,
  });
  match.games.push(game._id);

  // tally series score
  if (String(gameWinner) === String(match.teamA)) match.scoreA += 1;
  else match.scoreB += 1;
  match.status = 'ongoing';

  const io = req.app.get('io');

  if (mvp) await awardMvp(mvp, io);

  // series complete?
  if (match.scoreA >= target || match.scoreB >= target) {
    await match.save();
    await completeMatch(match._id, io);
    const refreshed = await Match.findById(match._id).populate('teamA teamB winner', 'name logo');
    io.to(`tournament:${tournament._id}`).emit('match-complete', refreshed);
    io.to(`tournament:${tournament._id}`).emit('score-update', refreshed);
    io.to(`tournament:${tournament._id}`).emit('bracket-update', { id: tournament._id });
    return res.json(refreshed);
  }

  await match.save();
  const populated = await Match.findById(match._id).populate('teamA teamB', 'name logo').populate('games');
  io.to(`tournament:${tournament._id}`).emit('score-update', populated);
  res.json(populated);
});

// Finalize a completed match: set winner, apply ELO, advance, achievements
export const completeMatch = async (matchId, io) => {
  const match = await Match.findById(matchId);
  if (!match || match.eloApplied) return;

  const winner = match.scoreA > match.scoreB ? match.teamA : match.teamB;
  const loser = match.scoreA > match.scoreB ? match.teamB : match.teamA;
  match.winner = winner;
  match.loser = loser;
  match.status = 'completed';

  // --- ELO update (team + members) ---
  const teamA = await Team.findById(match.teamA).populate('members', '_id elo');
  const teamB = await Team.findById(match.teamB).populate('members', '_id elo');
  if (teamA && teamB) {
    const resultA = String(winner) === String(teamA._id) ? 1 : 0;
    const { deltaA, deltaB } = computeMatchElo(teamA.elo, teamB.elo, resultA);
    match.eloChange = { teamA: deltaA, teamB: deltaB };

    // apply to each member
    for (const m of teamA.members) {
      await User.findByIdAndUpdate(m._id, {
        $inc: { elo: deltaA, ...(resultA ? { wins: 1 } : { losses: 1 }) },
      });
    }
    for (const m of teamB.members) {
      await User.findByIdAndUpdate(m._id, {
        $inc: { elo: deltaB, ...(resultA ? { losses: 1 } : { wins: 1 }) },
      });
    }
    // team win/loss + recompute team elo from members
    await Team.findByIdAndUpdate(winner, { $inc: { wins: 1 } });
    await Team.findByIdAndUpdate(loser, { $inc: { losses: 1 } });
    await recomputeTeamElo(teamA._id);
    await recomputeTeamElo(teamB._id);
  }

  match.eloApplied = true;
  await match.save();

  // --- Advance winner in single elimination ---
  if (match.nextMatch) {
    const next = await Match.findById(match.nextMatch);
    if (next) {
      if (match.nextSlot === 'A') next.teamA = winner;
      else next.teamB = winner;
      await next.save();
      io?.emit('match-start', { id: next._id });
    }
  }

  // --- Achievements ---
  await checkAchievementsForMatch({ match, winnerTeam: winner, io });

  // --- Tournament completion check ---
  await maybeCompleteTournament(match.tournament, io);
};

// If all matches are done (single elim final or round robin all played), finalize tournament
const maybeCompleteTournament = async (tournamentId, io) => {
  const tournament = await Tournament.findById(tournamentId);
  if (!tournament || tournament.status === 'completed') return;

  const remaining = await Match.countDocuments({
    tournament: tournamentId,
    status: { $ne: 'completed' },
    teamA: { $ne: null },
    teamB: { $ne: null },
  });
  if (remaining > 0) return;

  let champion;
  if (tournament.format === 'single_elimination') {
    const finalMatch = await Match.findOne({ tournament: tournamentId }).sort({ round: -1, matchNumber: 1 });
    champion = finalMatch?.winner;
  } else {
    // round robin: team with most match wins
    const matches = await Match.find({ tournament: tournamentId, status: 'completed' });
    const tally = {};
    matches.forEach((m) => {
      if (m.winner) tally[m.winner] = (tally[m.winner] || 0) + 1;
    });
    champion = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
  }

  tournament.status = 'completed';
  tournament.winner = champion;
  await tournament.save();

  // award achievements + record history for all participating teams
  const regs = await Registration.find({
    tournament: tournamentId,
    status: { $in: ['approved', 'paid'] },
  }).populate('team', 'members captain name');

  const allUserIds = new Set();
  let winnerUserIds = [];
  for (const r of regs) {
    await Team.findByIdAndUpdate(r.team._id, { $addToSet: { tournamentHistory: tournamentId } });
    (r.team.members || []).forEach((m) => {
      allUserIds.add(String(m));
      User.findByIdAndUpdate(m, { $addToSet: { tournamentHistory: tournamentId } }).exec();
    });
    if (champion && String(r.team._id) === String(champion)) {
      winnerUserIds = (r.team.members || []).map(String);
    }
  }

  await awardTournamentCompletion([...allUserIds], tournamentId, io);
  if (winnerUserIds.length) {
    await awardTournamentWinner(winnerUserIds, tournamentId, io);
    const champTeam = await Team.findById(champion);
    await FeedPost.create({
      author: champTeam.captain,
      type: 'tournament_win',
      game: tournament.game,
      content: `🏆 ${champTeam.name} won ${tournament.name}!`,
    });
  }

  io?.to(`tournament:${tournamentId}`).emit('tournament-update', { id: tournamentId, status: 'completed' });
};

// @route GET /api/matches/tournament/:tournamentId
export const matchesByTournament = asyncHandler(async (req, res) => {
  const matches = await Match.find({ tournament: req.params.tournamentId })
    .populate('teamA teamB winner', 'name logo elo')
    .sort({ round: 1, matchNumber: 1 });
  res.json(matches);
});
