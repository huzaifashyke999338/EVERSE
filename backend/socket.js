import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Message from './models/Message.js';
import { resolveChatTarget } from './utils/chatAuth.js';

// Build a stable DM room key from two user ids
export const dmRoom = (a, b) => `dm:${[String(a), String(b)].sort().join('-')}`;

let ioRef = null;
export const getIO = () => ioRef;

export const initSocket = (io) => {
  ioRef = io;

  // Authenticate socket connections via JWT (optional - spectators can connect read-only)
  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(); // allow anonymous (spectator) connections
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
    } catch {
      // ignore invalid token, treat as anonymous
    }
    next();
  });

  io.on('connection', async (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      await User.findByIdAndUpdate(socket.userId, { isOnline: true, lastSeen: new Date() });
      io.emit('presence', { userId: socket.userId, online: true });
    }

    // --- Room management ---
    socket.on('join-room', (room) => room && socket.join(room));
    socket.on('leave-room', (room) => room && socket.leave(room));

    socket.on('join-tournament', (id) => socket.join(`tournament:${id}`));
    socket.on('join-team', (id) => socket.join(`team:${id}`));
    socket.on('join-circle', (id) => socket.join(`circle:${id}`));
    socket.on('join-dm', (otherId) => {
      if (socket.userId) socket.join(dmRoom(socket.userId, otherId));
    });

    // --- Chat (also persisted via REST, but socket enables instant relay) ---
    socket.on('send-message', async (payload, ack) => {
      try {
        if (!socket.userId) return ack?.({ error: 'auth required' });
        const { scope, content, team, circle, recipient, mentions } = payload;
        if (!content) return ack?.({ error: 'Message content required' });

        // Authorize + derive the room server-side; never trust a client-supplied room.
        const { room, error } = await resolveChatTarget({
          scope,
          userId: socket.userId,
          team,
          circle,
          recipient,
        });
        if (error) return ack?.({ error });

        const msg = await Message.create({
          scope,
          room,
          sender: socket.userId,
          content,
          team,
          circle,
          recipient,
          mentions: mentions || [],
        });
        const populated = await msg.populate('sender', 'username avatar');

        const eventName =
          scope === 'dm' ? 'friend-message' :
          scope === 'team' ? 'team-chat' :
          scope === 'announcement' ? 'announcement' : 'circle-chat';
        io.to(room).emit(eventName, populated);
        io.to(room).emit('new-message', populated);

        // notify mentioned users
        (mentions || []).forEach((uid) =>
          io.to(`user:${uid}`).emit('mention', { room, message: populated })
        );
        ack?.({ ok: true, message: populated });
      } catch (e) {
        ack?.({ error: e.message });
      }
    });

    socket.on('typing', ({ room }) => {
      if (room) socket.to(room).emit('typing', { room, userId: socket.userId });
    });

    socket.on('mark-seen', async ({ room, messageId }) => {
      if (!socket.userId || !messageId) return;
      await Message.findByIdAndUpdate(messageId, { $addToSet: { seenBy: socket.userId } });
      io.to(room).emit('seen', { messageId, userId: socket.userId });
    });

    socket.on('disconnect', async () => {
      if (socket.userId) {
        await User.findByIdAndUpdate(socket.userId, { isOnline: false, lastSeen: new Date() });
        io.emit('presence', { userId: socket.userId, online: false });
      }
    });
  });
};
