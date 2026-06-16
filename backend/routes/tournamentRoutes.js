import express from 'express';
import {
  createTournament,
  listTournaments,
  getTournament,
  updateTournament,
  myTournaments,
  applyToTournament,
  reviewRegistration,
  withdrawRegistration,
  generateBracket,
  getBracket,
  editBracket,
  lockBracket,
} from '../controllers/tournamentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.get('/me/organized', protect, myTournaments);
router
  .route('/')
  .get(listTournaments)
  .post(protect, authorize('organizer', 'admin'), createTournament);

// registration review (organizer)
router.put('/registrations/:regId', protect, reviewRegistration);
router.delete('/registrations/:regId', protect, withdrawRegistration);

router.route('/:id').get(getTournament).put(protect, updateTournament);
router.post('/:id/apply', protect, applyToTournament);
router.post('/:id/seed', protect, generateBracket);
router.get('/:id/bracket', getBracket);
router.put('/:id/bracket', protect, editBracket);
router.post('/:id/lock', protect, lockBracket);

export default router;
