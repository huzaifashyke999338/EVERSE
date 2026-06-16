import express from 'express';
import {
  createCircle,
  listCircles,
  getCircle,
  joinCircle,
  handleJoinRequest,
  leaveCircle,
  toggleModerator,
  updateCircle,
  deleteCircle,
  circleLeaderboard,
  myCircles,
} from '../controllers/circleController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/me/list', protect, myCircles);
router.route('/').get(listCircles).post(protect, createCircle);
router.route('/:id').get(getCircle).put(protect, updateCircle).delete(protect, deleteCircle);
router.get('/:id/leaderboard', circleLeaderboard);
router.post('/:id/join', protect, joinCircle);
router.post('/:id/leave', protect, leaveCircle);
router.post('/:id/requests/:userId', protect, handleJoinRequest);
router.put('/:id/moderators/:userId', protect, toggleModerator);

export default router;
