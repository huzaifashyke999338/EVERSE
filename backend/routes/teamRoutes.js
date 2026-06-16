import express from 'express';
import {
  createTeam,
  listTeams,
  teamLeaderboard,
  getTeam,
  updateTeam,
  invitePlayer,
  respondInvite,
  removeMember,
  myTeams,
  myInvites,
} from '../controllers/teamController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/leaderboard', teamLeaderboard);
router.get('/me/list', protect, myTeams);
router.get('/me/invites', protect, myInvites);
router.route('/').get(listTeams).post(protect, createTeam);
router.route('/:id').get(getTeam).put(protect, updateTeam);
router.post('/:id/invite', protect, invitePlayer);
router.post('/:id/respond', protect, respondInvite);
router.delete('/:id/members/:userId', protect, removeMember);

export default router;
