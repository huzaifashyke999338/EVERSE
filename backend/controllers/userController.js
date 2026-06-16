import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Match from '../models/Match.js';
import Notification from '../models/Notification.js';

// @route GET /api/users/:id  (public profile)
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .populate('teams', 'name logo elo')
    .populate('badges')
    .populate('tournamentHistory', 'name game banner status');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  res.json(user);
});

// @route PUT /api/users/profile
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const fields = ['username', 'bio', 'gamerTag', 'region'];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) user[f] = req.body[f];
  });
  if (req.body.socialLinks) {
    user.socialLinks = { ...user.socialLinks.toObject?.() , ...req.body.socialLinks };
  }
  await user.save();
  res.json(user);
});

// @route PUT /api/users/avatar  (multipart, field "image")
export const updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No image uploaded');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: req.file.path },
    { new: true }
  );
  res.json(user);
});

// @route PUT /api/users/banner
export const updateBanner = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No image uploaded');
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { banner: req.file.path },
    { new: true }
  );
  res.json(user);
});

// @route GET /api/users/:id/matches
export const getMatchHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('teams');
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  const matches = await Match.find({
    status: 'completed',
    $or: [{ teamA: { $in: user.teams } }, { teamB: { $in: user.teams } }],
  })
    .populate('teamA teamB winner', 'name logo')
    .populate('tournament', 'name game')
    .sort({ updatedAt: -1 })
    .limit(50);
  res.json(matches);
});

// @route GET /api/users/leaderboard/players?region=&game=
export const playerLeaderboard = asyncHandler(async (req, res) => {
  const filter = { role: { $ne: 'admin' } };
  if (req.query.region) filter.region = req.query.region;
  const users = await User.find(filter)
    .select('username avatar elo wins losses region')
    .sort({ elo: -1 })
    .limit(100);
  res.json(users);
});

// @route POST /api/users/:id/friend  (send/accept friend - simplified: mutual add)
export const toggleFriend = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('Cannot friend yourself');
  }
  const me = await User.findById(req.user._id);
  const isFriend = me.friends.some((f) => String(f) === String(req.params.id));
  if (isFriend) {
    await User.findByIdAndUpdate(req.user._id, { $pull: { friends: req.params.id } });
    await User.findByIdAndUpdate(req.params.id, { $pull: { friends: req.user._id } });
    return res.json({ friend: false });
  }
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { friends: req.params.id } });
  await User.findByIdAndUpdate(req.params.id, { $addToSet: { friends: req.user._id } });
  await Notification.create({
    user: req.params.id,
    type: 'system',
    title: `${me.username} added you as a friend`,
    link: `/profile/${me._id}`,
  });
  res.json({ friend: true });
});

// @route GET /api/users/me/friends
export const getFriends = asyncHandler(async (req, res) => {
  const me = await User.findById(req.user._id).populate(
    'friends',
    'username avatar isOnline lastSeen elo'
  );
  res.json(me.friends);
});
