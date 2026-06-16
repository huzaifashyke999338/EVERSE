import express from 'express';
import {
  getDmHistory,
  getTeamHistory,
  getCircleHistory,
  sendMessage,
  togglePin,
  getPinned,
} from '../controllers/messageController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.get('/dm/:userId', getDmHistory);
router.get('/team/:teamId', getTeamHistory);
router.get('/circle/:circleId', getCircleHistory);
router.post('/', sendMessage);
router.put('/:id/pin', togglePin);
router.get('/:room/pinned', getPinned);

export default router;
