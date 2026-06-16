import asyncHandler from 'express-async-handler';
import Team from '../models/Team.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Match from '../models/Match.js';
import { averageElo } from '../utils/elo.js';

// Recompute and persist a team's ELO from current members
export const recomputeTeamElo = async (teamId) => {
  const team = await Team.findById(teamId).populate('members', 'elo');
  if (!team) return;
  team.elo = averageElo(team.members);
  await team.save();
  return team.elo;
};

// @route POST /api/teams
export const createTeam = asyncHandler(async (req, res) => {
  const { name, game, region, description } = req.body;
  if (!name || !game) {
    res.status(400);
    throw new Error('Team name and game are required');
  }
  const team = await Team.create({
    name,
    game,
    region,
    description,
    logo: req.body.logo || '',
    banner: req.body.banner || '',
    captain: req.user._id,
    members: [req.user._id],
    elo: req.user.elo,
  });
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { teams: team._id } });
  res.status(201).json(team);
});

// @route GET /api/teams
export const listTeams = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.game) filter.game = req.query.game;
  if (req.query.region) filter.region = req.query.region;
  const teams = await Team.find(filter)
    .populate('captain', 'username avatar')
    .sort({ elo: -1 })
    .limit(60);
  res.json(teams);
});

// @route GET /api/teams/leaderboard
export const teamLeaderboard = asyncHandler(async (req, res) => {
  const teams = await Team.find()
    .select('name logo elo wins losses game region')
    .sort({ elo: -1 })
    .limit(100);
  res.json(teams);
});

// @route GET /api/teams/:id
export const getTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id)
    .populate('captain', 'username avatar elo')
    .populate('members', 'username avatar elo region')
    .populate('invites', 'username avatar')
    .populate('tournamentHistory', 'name game status banner');
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  res.json(team);
});

// @route PUT /api/teams/:id
export const updateTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  if (String(team.captain) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the captain can edit the team');
  }
  ['name', 'game', 'region', 'description', 'logo', 'banner'].forEach((f) => {
    if (req.body[f] !== undefined) team[f] = req.body[f];
  });
  await team.save();
  res.json(team);
});

// @route POST /api/teams/:id/invite  { username }
export const invitePlayer = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  if (String(team.captain) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the captain can invite players');
  }
  const invitee = await User.findOne({ username: req.body.username });
  if (!invitee) {
    res.status(404);
    throw new Error('User not found');
  }
  if (team.members.some((m) => String(m) === String(invitee._id))) {
    res.status(400);
    throw new Error('User is already a member');
  }
  team.invites.addToSet(invitee._id);
  await team.save();
  await Notification.create({
    user: invitee._id,
    type: 'team_invite',
    title: `You've been invited to join ${team.name}`,
    link: `/teams/${team._id}`,
  });
  const io = req.app.get('io');
  io.to(`user:${invitee._id}`).emit('team-invite', { team: team._id, name: team.name });
  res.json({ message: 'Invitation sent' });
});

// @route POST /api/teams/:id/respond  { accept: bool }
export const respondInvite = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  if (!team.invites.some((i) => String(i) === String(req.user._id))) {
    res.status(400);
    throw new Error('No pending invite for this team');
  }
  team.invites.pull(req.user._id);
  if (req.body.accept) {
    team.members.addToSet(req.user._id);
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { teams: team._id } });
  }
  await team.save();
  if (req.body.accept) await recomputeTeamElo(team._id);
  const io = req.app.get('io');
  io.to(`team:${team._id}`).emit('team-update', { team: team._id });
  res.json({ message: req.body.accept ? 'Joined team' : 'Invite declined' });
});

// @route DELETE /api/teams/:id/members/:userId
export const removeMember = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) {
    res.status(404);
    throw new Error('Team not found');
  }
  const isCaptain = String(team.captain) === String(req.user._id);
  const isSelf = String(req.params.userId) === String(req.user._id);
  if (!isCaptain && !isSelf) {
    res.status(403);
    throw new Error('Not authorized to remove this member');
  }
  if (String(team.captain) === String(req.params.userId)) {
    res.status(400);
    throw new Error('Captain cannot be removed. Transfer captaincy or delete the team.');
  }
  team.members.pull(req.params.userId);
  await team.save();
  await User.findByIdAndUpdate(req.params.userId, { $pull: { teams: team._id } });
  await recomputeTeamElo(team._id);
  const io = req.app.get('io');
  io.to(`team:${team._id}`).emit('team-update', { team: team._id });
  res.json({ message: 'Member removed' });
});

// @route GET /api/teams/me/list  (teams I'm in)
export const myTeams = asyncHandler(async (req, res) => {
  const teams = await Team.find({ members: req.user._id })
    .populate('captain', 'username avatar')
    .populate('members', 'username avatar');
  res.json(teams);
});

// @route GET /api/teams/me/invites
export const myInvites = asyncHandler(async (req, res) => {
  const teams = await Team.find({ invites: req.user._id }).populate('captain', 'username avatar');
  res.json(teams);
});
