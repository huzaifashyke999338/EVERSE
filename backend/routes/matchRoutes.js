import express from 'express';
import {
  getMatch,
  submitGame,
  matchesByTournament,
} from '../controllers/matchController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/tournament/:tournamentId', matchesByTournament);
router.get('/:id', getMatch);
router.post('/:id/games', protect, submitGame);

export default router;
