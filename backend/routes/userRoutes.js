import express from 'express';
import {
  getUserProfile,
  updateProfile,
  updateAvatar,
  updateBanner,
  getMatchHistory,
  playerLeaderboard,
  toggleFriend,
  getFriends,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/leaderboard/players', playerLeaderboard);
router.put('/profile', protect, updateProfile);
router.put('/avatar', protect, upload.single('image'), updateAvatar);
router.put('/banner', protect, upload.single('image'), updateBanner);
router.get('/me/friends', protect, getFriends);
router.get('/:id', getUserProfile);
router.get('/:id/matches', getMatchHistory);
router.post('/:id/friend', protect, toggleFriend);

export default router;
