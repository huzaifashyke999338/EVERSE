import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Tournament from '../models/Tournament.js';
import Team from '../models/Team.js';
import Circle from '../models/Circle.js';
import Match from '../models/Match.js';
import FeedPost from '../models/FeedPost.js';

// @route GET /api/admin/users
// Escape user input before using it in a RegExp to prevent regex injection / ReDoS.
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getUsers = asyncHandler(async (req, res) => {
  const q = req.query.q ? new RegExp(escapeRegex(req.query.q), 'i') : null;
  const filter = q ? { $or: [{ username: q }, { email: q }] } : {};
  const users = await User.find(filter).select('username email role elo isSuspended isVerified createdAt').sort({ createdAt: -1 }).limit(200);
  res.json(users);
});

// @route PUT /api/admin/users/:id/suspend  { suspend: bool }
export const suspendUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }
  if (user.role === 'admin') {
    res.status(400);
    throw new Error('Cannot suspend an admin');
  }
  user.isSuspended = !!req.body.suspend;
  await user.save();
  res.json({ message: user.isSuspended ? 'User suspended' : 'User reinstated' });
});

// @route PUT /api/admin/users/:id/role  { role }
export const changeRole = asyncHandler(async (req, res) => {
  const valid = ['player', 'organizer', 'admin', 'spectator'];
  if (!valid.includes(req.body.role)) {
    res.status(400);
    throw new Error('Invalid role');
  }

  // An admin can't change their own role (prevents accidental self-lockout).
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('You cannot change your own role');
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    res.status(404);
    throw new Error('User not found');
  }

  // Don't allow demoting the last remaining admin.
  if (target.role === 'admin' && req.body.role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      res.status(400);
      throw new Error('Cannot demote the last remaining admin');
    }
  }

  target.role = req.body.role;
  await target.save();
  res.json(target);
});

// @route GET /api/admin/tournaments
export const getAllTournaments = asyncHandler(async (req, res) => {
  const tournaments = await Tournament.find()
    .populate('organizer', 'username')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(tournaments);
});

// @route PUT /api/admin/tournaments/:id  (moderate: change status / cancel)
export const moderateTournament = asyncHandler(async (req, res) => {
  const t = await Tournament.findByIdAndUpdate(
    req.params.id,
    { ...(req.body.status && { status: req.body.status }) },
    { new: true }
  );
  if (!t) {
    res.status(404);
    throw new Error('Tournament not found');
  }
  res.json(t);
});

// @route GET /api/admin/circles
export const getAllCircles = asyncHandler(async (req, res) => {
  const circles = await Circle.find().populate('owner', 'username').sort({ createdAt: -1 }).limit(200);
  res.json(circles);
});

// @route DELETE /api/admin/circles/:id
export const deleteCircle = asyncHandler(async (req, res) => {
  await Circle.findByIdAndDelete(req.params.id);
  res.json({ message: 'Circle deleted' });
});

// @route GET /api/admin/posts  (moderation queue)
export const getAllPosts = asyncHandler(async (req, res) => {
  const posts = await FeedPost.find().populate('author', 'username').sort({ createdAt: -1 }).limit(100);
  res.json(posts);
});

// @route PUT /api/admin/posts/:id/hide  { hidden }
export const hidePost = asyncHandler(async (req, res) => {
  const post = await FeedPost.findByIdAndUpdate(
    req.params.id,
    { hidden: !!req.body.hidden },
    { new: true }
  );
  res.json(post);
});

// @route DELETE /api/admin/posts/:id/comments/:commentId
export const deleteComment = asyncHandler(async (req, res) => {
  const post = await FeedPost.findById(req.params.id);
  if (!post) {
    res.status(404);
    throw new Error('Post not found');
  }
  post.comments.id(req.params.commentId)?.deleteOne();
  await post.save();
  res.json({ message: 'Comment removed' });
});

// @route GET /api/admin/analytics
export const getAnalytics = asyncHandler(async (req, res) => {
  const [totalUsers, activeTournaments, totalTeams, totalCircles, completedMatches, suspended] =
    await Promise.all([
      User.countDocuments(),
      Tournament.countDocuments({ status: { $in: ['registration', 'ongoing'] } }),
      Team.countDocuments(),
      Circle.countDocuments(),
      Match.countDocuments({ status: 'completed' }),
      User.countDocuments({ isSuspended: true }),
    ]);
  res.json({ totalUsers, activeTournaments, totalTeams, totalCircles, completedMatches, suspended });
});
