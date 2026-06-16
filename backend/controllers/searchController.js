import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Tournament from '../models/Tournament.js';
import Circle from '../models/Circle.js';

// @route GET /api/search?q=&type=&game=&region=&status=&online=&minElo=&maxElo=&openSlots=&privacy=
export const globalSearch = asyncHandler(async (req, res) => {
  const { q = '', type = 'all', game, region, status, online, minElo, maxElo, privacy } = req.query;
  const rx = q ? new RegExp(q.trim(), 'i') : null;
  const result = {};

  const eloRange = {};
  if (minElo) eloRange.$gte = Number(minElo);
  if (maxElo) eloRange.$lte = Number(maxElo);

  if (type === 'all' || type === 'players') {
    const f = { role: { $ne: 'admin' } };
    if (rx) f.$or = [{ username: rx }, { gamerTag: rx }];
    if (region) f.region = region;
    if (Object.keys(eloRange).length) f.elo = eloRange;
    result.players = await User.find(f).select('username avatar elo region wins losses').limit(30);
  }

  if (type === 'all' || type === 'teams') {
    const f = {};
    if (rx) f.name = rx;
    if (game) f.game = game;
    if (region) f.region = region;
    if (Object.keys(eloRange).length) f.elo = eloRange;
    result.teams = await Team.find(f).select('name logo elo game region members').limit(30);
  }

  if (type === 'all' || type === 'tournaments') {
    const f = {};
    if (rx) f.name = rx;
    if (game) f.game = game;
    if (region) f.region = region;
    if (status) f.status = status;
    if (online !== undefined && online !== '') f.isOnline = online === 'true';
    result.tournaments = await Tournament.find(f)
      .select('name game banner status region entryFee schedule isOnline')
      .limit(30);
  }

  if (type === 'all' || type === 'circles') {
    const f = {};
    if (rx) f.name = rx;
    if (game) f.gameTags = game;
    if (region) f.region = region;
    if (privacy) f.privacy = privacy;
    result.circles = await Circle.find(f).select('name logo region privacy gameTags members').limit(30);
  }

  res.json(result);
});
