import Team from '../models/Team.js';
import Circle from '../models/Circle.js';
import { dmRoom } from '../socket.js';

/**
 * Authorize a chat send and derive the canonical room key for it.
 * Shared by the REST controller and the Socket.IO relay so both paths
 * enforce the same membership rules (no writing into rooms you're not in).
 *
 * Returns { room } on success, or { error, status } on failure.
 */
export const resolveChatTarget = async ({ scope, userId, team, circle, recipient }) => {
  if (scope === 'dm') {
    if (!recipient) return { error: 'recipient required', status: 400 };
    return { room: dmRoom(userId, recipient) };
  }

  if (scope === 'team') {
    const t = await Team.findById(team);
    if (!t || !t.members.some((m) => String(m) === String(userId))) {
      return { error: 'Not a team member', status: 403 };
    }
    return { room: `team:${team}` };
  }

  if (scope === 'circle' || scope === 'announcement') {
    const c = await Circle.findById(circle);
    if (!c) return { error: 'Circle not found', status: 404 };

    if (scope === 'announcement') {
      const canPost =
        String(c.owner) === String(userId) ||
        c.moderators.some((m) => String(m) === String(userId));
      if (!canPost) return { error: 'Only owner/moderators can post announcements', status: 403 };
      return { room: `circle:${circle}:announcement` };
    }

    if (!c.members.some((m) => String(m) === String(userId))) {
      return { error: 'Not a circle member', status: 403 };
    }
    return { room: `circle:${circle}` };
  }

  return { error: 'Invalid message scope', status: 400 };
};
