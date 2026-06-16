import asyncHandler from 'express-async-handler';
import Message from '../models/Message.js';
import Team from '../models/Team.js';
import Circle from '../models/Circle.js';
import { dmRoom } from '../socket.js';
import { resolveChatTarget } from '../utils/chatAuth.js';

// @route GET /api/messages/dm/:userId  (history with a friend)
export const getDmHistory = asyncHandler(async (req, res) => {
  const room = dmRoom(req.user._id, req.params.userId);
  const messages = await Message.find({ room })
    .populate('sender', 'username avatar')
    .sort({ createdAt: 1 })
    .limit(200);
  res.json({ room, messages });
});

// @route GET /api/messages/team/:teamId
export const getTeamHistory = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.teamId);
  if (!team || !team.members.some((m) => String(m) === String(req.user._id))) {
    res.status(403);
    throw new Error('Not a team member');
  }
  const room = `team:${req.params.teamId}`;
  const messages = await Message.find({ room })
    .populate('sender', 'username avatar')
    .sort({ createdAt: 1 })
    .limit(200);
  res.json({ room, messages });
});

// @route GET /api/messages/circle/:circleId?announcement=true
export const getCircleHistory = asyncHandler(async (req, res) => {
  const circle = await Circle.findById(req.params.circleId);
  if (!circle) {
    res.status(404);
    throw new Error('Circle not found');
  }
  const isMember = circle.members.some((m) => String(m) === String(req.user._id));
  if (circle.privacy === 'private' && !isMember) {
    res.status(403);
    throw new Error('Not a circle member');
  }
  const scope = req.query.announcement === 'true' ? 'announcement' : 'circle';
  const room = `circle:${req.params.circleId}${scope === 'announcement' ? ':announcement' : ''}`;
  const messages = await Message.find({ room })
    .populate('sender', 'username avatar')
    .sort({ createdAt: 1 })
    .limit(200);
  res.json({ room, messages });
});

// @route POST /api/messages  (REST fallback for sending; socket is primary)
// body: { scope, room, content, team, circle, recipient, mentions }
export const sendMessage = asyncHandler(async (req, res) => {
  const { scope, content } = req.body;
  const { team, circle, recipient } = req.body;
  if (!content) {
    res.status(400);
    throw new Error('Message content required');
  }

  // Authorization + room derivation per scope (shared with the socket relay)
  const { room, error, status } = await resolveChatTarget({
    scope,
    userId: req.user._id,
    team,
    circle,
    recipient,
  });
  if (error) {
    res.status(status);
    throw new Error(error);
  }

  const msg = await Message.create({
    scope,
    room,
    sender: req.user._id,
    content,
    team,
    circle,
    recipient,
    mentions: req.body.mentions || [],
  });
  const populated = await msg.populate('sender', 'username avatar');

  const io = req.app.get('io');
  const event =
    scope === 'dm' ? 'friend-message' :
    scope === 'team' ? 'team-chat' :
    scope === 'announcement' ? 'announcement' : 'circle-chat';
  io.to(room).emit(event, populated);
  io.to(room).emit('new-message', populated);
  res.status(201).json(populated);
});

// @route PUT /api/messages/:id/pin
export const togglePin = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg) {
    res.status(404);
    throw new Error('Message not found');
  }
  msg.pinned = !msg.pinned;
  await msg.save();
  req.app.get('io').to(msg.room).emit('message-pinned', { id: msg._id, pinned: msg.pinned });
  res.json(msg);
});

// @route GET /api/messages/:room/pinned
export const getPinned = asyncHandler(async (req, res) => {
  const messages = await Message.find({ room: req.params.room, pinned: true })
    .populate('sender', 'username avatar')
    .sort({ createdAt: -1 });
  res.json(messages);
});
