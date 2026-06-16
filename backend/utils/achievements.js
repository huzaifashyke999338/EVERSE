import Achievement from '../models/Achievement.js';
import Match from '../models/Match.js';
import Notification from '../models/Notification.js';
import FeedPost from '../models/FeedPost.js';

const BADGES = {
  first_tournament: { title: 'First Blood', description: 'Completed your first tournament', icon: '🎮' },
  tournament_winner: { title: 'Champion', description: 'Won a tournament', icon: '🏆' },
  mvp: { title: 'MVP', description: 'Earned MVP in a game', icon: '⭐' },
  winning_streak: { title: 'On Fire', description: 'Won 3 matches in a row', icon: '🔥' },
  active_participant: { title: 'Grinder', description: 'Played 10+ matches', icon: '💪' },
};

// Award a badge if the user doesn't already have it. Idempotent.
const award = async (userId, key, io, tournamentId) => {
  const meta = BADGES[key];
  if (!meta) return null;
  const existing = await Achievement.findOne({ user: userId, key });
  if (existing) return null;

  let badge;
  try {
    badge = await Achievement.create({ user: userId, key, tournament: tournamentId, ...meta });
  } catch (e) {
    if (e.code === 11000) return null; // race: already awarded
    throw e;
  }

  // attach to user's badges
  const User = (await import('../models/User.js')).default;
  await User.findByIdAndUpdate(userId, { $addToSet: { badges: badge._id } });

  await Notification.create({
    user: userId,
    type: 'achievement',
    title: `Achievement unlocked: ${meta.title}`,
    body: meta.description,
    link: '/profile',
  });

  await FeedPost.create({
    author: userId,
    type: 'new_badge',
    content: `Unlocked the "${meta.title}" badge ${meta.icon}`,
  });

  if (io) io.to(`user:${userId}`).emit('achievement', badge);
  return badge;
};

/**
 * Check + award achievements for a list of users after a completed match.
 * winners get streak/winner checks; everyone gets participation checks.
 */
export const checkAchievementsForMatch = async ({ match, winnerTeam, io }) => {
  const Team = (await import('../models/Team.js')).default;
  const teams = await Team.find({ _id: { $in: [match.teamA, match.teamB].filter(Boolean) } }).populate(
    'members',
    '_id'
  );

  for (const team of teams) {
    const isWinner = winnerTeam && String(team._id) === String(winnerTeam);
    for (const member of team.members) {
      const uid = member._id;

      // active_participant: 10+ completed matches
      const played = await Match.countDocuments({
        status: 'completed',
        $or: [{ teamA: team._id }, { teamB: team._id }],
      });
      if (played >= 10) await award(uid, 'active_participant', io);

      if (isWinner) {
        // winning streak: last 3 completed matches for this team all won
        const recent = await Match.find({
          status: 'completed',
          $or: [{ teamA: team._id }, { teamB: team._id }],
        })
          .sort({ updatedAt: -1 })
          .limit(3);
        const streak =
          recent.length >= 3 && recent.every((m) => String(m.winner) === String(team._id));
        if (streak) await award(uid, 'winning_streak', io);
      }
    }
  }
};

export const awardTournamentCompletion = async (userIds, tournamentId, io) => {
  for (const uid of userIds) await award(uid, 'first_tournament', io, tournamentId);
};

export const awardTournamentWinner = async (userIds, tournamentId, io) => {
  for (const uid of userIds) await award(uid, 'tournament_winner', io, tournamentId);
};

export const awardMvp = async (userId, io) => award(userId, 'mvp', io);

export { BADGES };
