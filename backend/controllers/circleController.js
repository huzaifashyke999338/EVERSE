import asyncHandler from 'express-async-handler';
import Circle from '../models/Circle.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import Message from '../models/Message.js';
import Tournament from '../models/Tournament.js';

const isOwnerOrMod = (circle, userId) =>
  String(circle.owner) === String(userId) ||
  circle.moderators.some((m) => String(m) === String(userId));

// @route POST /api/circles
export const createCircle = asyncHandler(async (req, res) => {
  const { name, description, gameTags, region, privacy, logo, banner } = req.body;
  if (!name) {
    res.status(400);
    throw new Error('Circle name is required');
  }
  const circle = await Circle.create({
    name,
    description,
    gameTags: gameTags || [],
    region,
    privacy: privacy || 'public',
    logo,
    banner,
    owner: req.user._id,
    members: [req.user._id],
  });
  res.status(201).json(circle);
});

// @route GET /api/circles
export const listCircles = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.region) filter.region = req.query.region;
  if (req.query.privacy) filter.privacy = req.query.privacy;
  if (req.query.game) filter.gameTags = req.query.game;
  const circles = await Circle.find(filter)
    .populate('owner', 'username avatar')
    .sort({ createdAt: -1 })
    .limit(60);
  res.json(circles);
});

// @route GET /api/circles/:id
export const getCircle = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id)
    .populate('owner', 'username avatar elo')
    .populate('moderators', 'username avatar')
    .populate('members', 'username avatar elo')
    .populate('tournaments', 'name game status banner');
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  res.json(circle);
});

// @route POST /api/circles/:id/join
export const joinCircle = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (circle.members.some((m) => String(m) === String(req.user._id))) {
    return res.json({ message: 'Already a member' });
  }
  if (circle.privacy === 'private') {
    circle.joinRequests.addToSet(req.user._id);
    await circle.save();
    await Notification.create({
      user: circle.owner,
      type: 'circle',
      title: `${req.user.username} requested to join ${circle.name}`,
      link: `/circles/${circle._id}`,
    });
    return res.json({ message: 'Join request sent' });
  }
  circle.members.addToSet(req.user._id);
  await circle.save();
  req.app.get('io').to(`circle:${circle._id}`).emit('circle-update', { id: circle._id });
  res.json({ message: 'Joined circle' });
});

// @route POST /api/circles/:id/requests/:userId  { accept }
export const handleJoinRequest = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (!isOwnerOrMod(circle, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  circle.joinRequests.pull(req.params.userId);
  if (req.body.accept) {
    circle.members.addToSet(req.params.userId);
    await Notification.create({
      user: req.params.userId,
      type: 'circle',
      title: `You were accepted into ${circle.name}`,
      link: `/circles/${circle._id}`,
    });
  }
  await circle.save();
  res.json({ message: 'Request handled' });
});

// @route POST /api/circles/:id/leave
export const leaveCircle = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (String(circle.owner) === String(req.user._id)) {
    res.status(400);
    throw new Error('Owner cannot leave. Transfer ownership or delete the circle.');
  }
  circle.members.pull(req.user._id);
  circle.moderators.pull(req.user._id);
  await circle.save();
  res.json({ message: 'Left circle' });
});

// @route PUT /api/circles/:id/moderators/:userId  { add: bool }
export const toggleModerator = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (String(circle.owner) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the owner can manage moderators');
  }
  if (req.body.add) circle.moderators.addToSet(req.params.userId);
  else circle.moderators.pull(req.params.userId);
  await circle.save();
  res.json({ message: 'Moderators updated' });
});

// @route PUT /api/circles/:id
export const updateCircle = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (!isOwnerOrMod(circle, req.user._id)) {
    res.status(403);
    throw new Error('Not authorized');
  }
  ['name', 'description', 'region', 'privacy', 'logo', 'banner', 'gameTags'].forEach((f) => {
    if (req.body[f] !== undefined) circle[f] = req.body[f];
  });
  await circle.save();
  res.json(circle);
});

// @route DELETE /api/circles/:id
export const deleteCircle = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  if (String(circle.owner) !== String(req.user._id)) {
    res.status(403);
    throw new Error('Only the owner can delete this circle');
  }
  // Clean up related data: remove circle chat/announcements, unlink tournaments.
  await Message.deleteMany({ circle: circle._id });
  await Tournament.updateMany({ circle: circle._id }, { $unset: { circle: '' } });
  await circle.deleteOne();
  res.json({ message: 'Circle deleted' });
});

// @route GET /api/circles/:id/leaderboard
export const circleLeaderboard = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.id);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  const members = await User.find({ _id: { $in: circle.members } })
    .select('username avatar elo wins losses')
    .sort({ elo: -1 });
  res.json(members);
});

// @route GET /api/circles/me/list
export const myCircles = asyncHandler(async (req, res) => {
  const circles = await Circle.find({ members: req.user._id }).populate('owner', 'username avatar');
  res.json(circles);
});
