import express from 'express';
import {
  getUsers,
  suspendUser,
  changeRole,
  getAllTournaments,
  moderateTournament,
  getAllCircles,
  deleteCircle,
  getAllPosts,
  hidePost,
  deleteComment,
  getAnalytics,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/rbacMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/users', getUsers);
router.put('/users/:id/suspend', suspendUser);
router.put('/users/:id/role', changeRole);
router.get('/tournaments', getAllTournaments);
router.put('/tournaments/:id', moderateTournament);
router.get('/circles', getAllCircles);
router.delete('/circles/:id', deleteCircle);
router.get('/posts', getAllPosts);
router.put('/posts/:id/hide', hidePost);
router.delete('/posts/:id/comments/:commentId', deleteComment);

export default router;
